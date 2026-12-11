"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { assertViewer, STAFF } from "@/auth";
import { db } from "@/lib/db";
import { day } from "@/lib/demo-data";
import { draftEstimate, type DraftSource } from "@/lib/ai/estimate";
import { buildEstimate } from "@/lib/estimate";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { money, quoteTotals } from "@/lib/money";
import { log, nextNumber } from "@/lib/queries";

const lineSchema = z.object({
  kind: z.enum(["LABOR", "MATERIAL", "OTHER"]),
  description: z.string().trim().min(1, "Every line needs a description").max(160),
  unit: z.string().trim().min(1).max(16),
  qty: z.number().int().min(1, "Quantities must be above zero").max(10_000_000),
  unitCents: z.number().int().min(0).max(100_000_000),
});
const quoteSchema = z.object({
  items: z.array(lineSchema).min(1, "Add at least one line").max(80),
  notes: z.string().max(1500),
  taxBp: z.number().int().min(0).max(2000),
  depositPct: z.number().int().min(0).max(100),
  validUntil: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export type QuoteInput = z.infer<typeof quoteSchema>;
export type DraftResult = { ok: true; lines: z.infer<typeof lineSchema>[]; assumptions: string[]; questions: string[]; source: DraftSource } | { ok: false; error: string };

async function editable(quoteId: string) {
  const quote = await db.quote.findUnique({ where: { id: quoteId }, include: { job: true } });
  if (!quote) throw new Error("Quote not found");
  if (quote.status !== "DRAFT") throw new Error("Only drafts can be changed. Use “Edit again” first.");
  return quote;
}

async function aiAllowed() {
  return rateLimit(`estimate:${clientIp(await headers())}`, 12, 10 * 60_000).ok;
}

/** New draft quote for a job, pre-filled from the job description (AI, or rules as a fallback). */
export async function createQuote(jobId: string) {
  const viewer = await assertViewer(STAFF);
  const job = await db.job.findUnique({ where: { id: jobId } });
  if (!job) throw new Error("Job not found");
  const book = await db.priceItem.findMany();
  const draft = (await aiAllowed()) ? await draftEstimate(job.description, book) : { ...buildEstimate(job.description, book), questions: [] as string[], source: "rules" as const };
  const quote = await db.$transaction(async (tx) => {
    const number = await nextNumber("quote", tx);
    return tx.quote.create({
      data: {
        number,
        jobId,
        validUntil: day(30),
        notes: [
          "Price includes all labor, materials and cleanup listed. Any hidden damage found after demolition is quoted separately before work continues.",
          ...(draft.assumptions.length ? ["", "Assumptions:", ...draft.assumptions.map((a) => `- ${a}`)] : []),
        ].join("\n"),
        items: { create: draft.lines.map((l, i) => ({ kind: l.kind, description: l.description, unit: l.unit, qty: l.qty, unitCents: l.unitCents, position: i })) },
      },
    });
  });
  if (job.stage === "LEAD") await db.job.update({ where: { id: jobId }, data: { stage: "ESTIMATING" } });
  await log({ kind: "quote", text: `Draft quote Q-${quote.number} started${draft.source === "ai" ? " with an AI draft" : ""}`, jobId, clientId: job.clientId, userId: viewer.id });
  redirect(`/app/quotes/${quote.id}${draft.questions.length ? `?q=${encodeURIComponent(JSON.stringify(draft.questions))}` : ""}`);
}

/** AI draft for the editor: returns lines, the editor decides whether to add or replace. */
export async function draftLines(quoteId: string, description: string): Promise<DraftResult> {
  await assertViewer(STAFF);
  await editable(quoteId);
  const text = description.trim().slice(0, 2000);
  if (text.length < 10) return { ok: false, error: "Describe the work in a sentence or two." };
  if (!(await aiAllowed())) return { ok: false, error: "Too many drafts in a row. Try again in a few minutes." };
  const book = await db.priceItem.findMany();
  const d = await draftEstimate(text, book);
  if (!d.lines.length) return { ok: false, error: "Nothing in the price book matches this description." };
  return { ok: true, lines: d.lines.map(({ kind, description, unit, qty, unitCents }) => ({ kind, description, unit, qty, unitCents })), assumptions: d.assumptions, questions: d.questions, source: d.source };
}

export async function saveQuote(quoteId: string, input: QuoteInput): Promise<{ error?: string }> {
  await assertViewer(STAFF);
  const parsed = quoteSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const quote = await editable(quoteId);
  const d = parsed.data;
  await db.quote.update({
    where: { id: quoteId },
    data: {
      notes: d.notes,
      taxBp: d.taxBp,
      depositPct: d.depositPct,
      validUntil: new Date(`${d.validUntil}T00:00:00Z`),
      items: { deleteMany: {}, create: d.items.map((l, i) => ({ ...l, position: i })) },
    },
  });
  revalidatePath(`/app/quotes/${quoteId}`);
  revalidatePath(`/app/jobs/${quote.jobId}`);
  return {};
}

export async function sendQuote(quoteId: string) {
  const viewer = await assertViewer(STAFF);
  const quote = await db.quote.findUnique({ where: { id: quoteId }, include: { items: true, job: true } });
  if (!quote || quote.status !== "DRAFT") throw new Error("Only a draft can be sent");
  if (!quote.items.length) throw new Error("Add at least one line before sending");
  await db.quote.update({ where: { id: quoteId }, data: { status: "SENT", sentAt: new Date() } });
  if (quote.job.stage === "LEAD") await db.job.update({ where: { id: quote.jobId }, data: { stage: "ESTIMATING" } });
  await log({ kind: "quote", text: `Quote Q-${quote.number} sent: ${money(quoteTotals(quote.items, quote.taxBp).total)}`, jobId: quote.jobId, clientId: quote.job.clientId, userId: viewer.id });
  revalidatePath("/app", "layout");
}

/** Back to draft, so a sent (not yet answered) quote can be changed. */
export async function reopenQuote(quoteId: string) {
  const viewer = await assertViewer(STAFF);
  const quote = await db.quote.findUnique({ where: { id: quoteId }, include: { job: true } });
  if (!quote || quote.status !== "SENT") throw new Error("Only a sent quote without an answer can be edited again");
  await db.quote.update({ where: { id: quoteId }, data: { status: "DRAFT", sentAt: null } });
  await log({ kind: "quote", text: `Quote Q-${quote.number} taken back for changes`, jobId: quote.jobId, clientId: quote.job.clientId, userId: viewer.id });
  revalidatePath("/app", "layout");
}

export async function deleteQuote(quoteId: string) {
  await assertViewer(STAFF);
  const quote = await editable(quoteId);
  await db.quote.delete({ where: { id: quoteId } });
  redirect(`/app/jobs/${quote.jobId}`);
}
