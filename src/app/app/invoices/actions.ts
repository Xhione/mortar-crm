"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertViewer, STAFF } from "@/auth";
import { db } from "@/lib/db";
import { markInvoicePaid } from "@/lib/billing";
import { parseInputDate } from "@/lib/dates";
import { docNumber, money, parseCents } from "@/lib/money";
import { log, nextNumber } from "@/lib/queries";

export type InvoiceFormState = { error?: string; ok?: boolean };

const KIND_LABEL = { DEPOSIT: "Deposit", PROGRESS: "Progress payment", FINAL: "Final payment" } as const;
const invoiceSchema = z.object({ kind: z.enum(["DEPOSIT", "PROGRESS", "FINAL"]), amount: z.string(), dueDate: z.string(), send: z.string().optional() });

export async function createInvoice(jobId: string, _prev: InvoiceFormState, form: FormData): Promise<InvoiceFormState> {
  const viewer = await assertViewer(STAFF);
  const parsed = invoiceSchema.safeParse(Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)])));
  if (!parsed.success) return { error: "Check the form" };
  const cents = parseCents(parsed.data.amount);
  if (!cents || cents <= 0) return { error: "Enter an amount, like 1,250.00" };
  if (cents > 100_000_000) return { error: "That amount is too large" };
  const due = parseInputDate(parsed.data.dueDate);
  if (!due) return { error: "Pick a due date" };
  const job = await db.job.findUnique({ where: { id: jobId } });
  if (!job) return { error: "Job not found" };
  const send = parsed.data.send === "1";
  const number = await nextNumber("invoice");
  await db.invoice.create({
    data: {
      number,
      jobId,
      clientId: job.clientId,
      kind: parsed.data.kind,
      description: `${KIND_LABEL[parsed.data.kind]}: J-${job.number} ${job.title}`,
      amountCents: cents,
      status: send ? "SENT" : "DRAFT",
      sentAt: send ? new Date() : null,
      dueDate: due,
    },
  });
  await log({ kind: "invoice", text: `Invoice INV-${number} ${send ? "sent" : "drafted"}: ${money(cents)}`, jobId, clientId: job.clientId, userId: viewer.id });
  revalidatePath("/app", "layout");
  return { ok: true };
}

async function load(id: string) {
  const inv = await db.invoice.findUnique({ where: { id } });
  if (!inv) throw new Error("Invoice not found");
  return inv;
}

export async function sendInvoice(id: string) {
  const viewer = await assertViewer(STAFF);
  const inv = await load(id);
  if (inv.status !== "DRAFT") throw new Error("Only drafts can be sent");
  await db.invoice.update({ where: { id }, data: { status: "SENT", sentAt: new Date() } });
  await log({ kind: "invoice", text: `${docNumber("INV", inv.number)} sent: ${money(inv.amountCents)}`, jobId: inv.jobId, clientId: inv.clientId, userId: viewer.id });
  revalidatePath("/app", "layout");
}

export async function markPaid(id: string) {
  const viewer = await assertViewer(STAFF);
  await markInvoicePaid(id, "recorded by the office", viewer.id);
  revalidatePath("/app", "layout");
}

export async function voidInvoice(id: string) {
  const viewer = await assertViewer(STAFF);
  const inv = await load(id);
  if (inv.status === "PAID") throw new Error("A paid invoice cannot be voided");
  await db.invoice.update({ where: { id }, data: { status: "VOID" } });
  await log({ kind: "invoice", text: `${docNumber("INV", inv.number)} voided`, jobId: inv.jobId, clientId: inv.clientId, userId: viewer.id });
  revalidatePath("/app", "layout");
}
