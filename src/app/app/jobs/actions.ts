"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { assertViewer, STAFF } from "@/auth";
import { db } from "@/lib/db";
import { parseInputDate } from "@/lib/dates";
import { jobScope, log, nextNumber } from "@/lib/queries";
import { canMove, STAGE_LABEL, type Stage } from "@/lib/stages";
import { randomBytes } from "node:crypto";

const STAGES = ["LEAD", "ESTIMATING", "SCHEDULED", "IN_PROGRESS", "COMPLETED", "CLOSED", "LOST"] as const;

export type FormState = { error?: string; ok?: boolean; fields?: Record<string, string> };

const text = (max: number) => z.string().trim().max(max);
const jobSchema = z.object({
  clientId: z.string().optional(),
  newName: text(80).optional(),
  newEmail: z.union([z.literal(""), z.email()]).optional(),
  newPhone: text(40).optional(),
  title: text(100).min(3, "Give the job a short title"),
  address: text(160).min(5, "Where is the job?"),
  description: text(2000).min(10, "Describe the work in a sentence or two"),
});

const portalToken = () => randomBytes(18).toString("base64url");

export async function createJob(_prev: FormState, form: FormData): Promise<FormState> {
  const viewer = await assertViewer(STAFF);
  const raw = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
  const parsed = jobSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields: raw };
  const d = parsed.data;

  let clientId = d.clientId && d.clientId !== "new" ? d.clientId : "";
  if (!clientId) {
    if (!d.newName || d.newName.length < 2) return { error: "Enter the new client's name", fields: raw };
    const client = await db.client.create({ data: { name: d.newName, email: d.newEmail ?? "", phone: d.newPhone ?? "", address: d.address, portalToken: portalToken() } });
    clientId = client.id;
  } else if (!(await db.client.findUnique({ where: { id: clientId } }))) {
    return { error: "That client no longer exists", fields: raw };
  }

  const job = await db.$transaction(async (tx) => {
    const number = await nextNumber("job", tx);
    return tx.job.create({ data: { number, title: d.title, address: d.address, description: d.description, clientId } });
  });
  await log({ kind: "lead", text: `New job J-${job.number}: ${job.title}`, jobId: job.id, clientId, userId: viewer.id });
  redirect(`/app/jobs/${job.id}`);
}

export async function moveJob(jobId: string, to: Stage) {
  const viewer = await assertViewer();
  if (!STAGES.includes(to)) throw new Error("Unknown stage");
  const job = await db.job.findFirst({ where: { id: jobId, ...jobScope(viewer) } });
  if (!job) throw new Error("Job not found");
  if (!canMove(viewer.role, job.stage, to)) throw new Error("Your role cannot make this move");
  await db.job.update({ where: { id: jobId }, data: { stage: to } });
  await log({ kind: "stage", text: `Moved to ${STAGE_LABEL[to]}`, jobId, clientId: job.clientId, userId: viewer.id });
  revalidatePath("/app", "layout");
}

const detailsSchema = z.object({
  title: text(100).min(3),
  address: text(160).min(5),
  description: text(2000).min(10),
  startDate: z.string(),
  endDate: z.string(),
});

export async function updateJob(jobId: string, _prev: FormState, form: FormData): Promise<FormState> {
  const viewer = await assertViewer(STAFF);
  const raw = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
  const parsed = detailsSchema.safeParse(raw);
  if (!parsed.success) return { error: "Check the title, address and description", fields: raw };
  const start = parseInputDate(parsed.data.startDate);
  const end = parseInputDate(parsed.data.endDate) ?? start;
  if (start && end && end < start) return { error: "The end date is before the start", fields: raw };
  const crew = form.getAll("crew").map(String);
  const valid = await db.user.findMany({ where: { id: { in: crew }, role: "CREW" }, select: { id: true } });

  const job = await db.job.update({
    where: { id: jobId },
    data: {
      title: parsed.data.title,
      address: parsed.data.address,
      description: parsed.data.description,
      startDate: start,
      endDate: start ? end : null,
      crew: { deleteMany: {}, create: valid.map((u) => ({ userId: u.id })) },
    },
  });
  await log({ kind: "edit", text: "Job details updated", jobId, clientId: job.clientId, userId: viewer.id });
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function addNote(jobId: string, _prev: FormState, form: FormData): Promise<FormState> {
  const viewer = await assertViewer();
  const note = String(form.get("note") ?? "").trim().slice(0, 600);
  if (note.length < 2) return { error: "Write a note first" };
  const job = await db.job.findFirst({ where: { id: jobId, ...jobScope(viewer) } });
  if (!job) return { error: "Job not found" };
  await log({ kind: "note", text: note, jobId, clientId: job.clientId, userId: viewer.id });
  revalidatePath(`/app/jobs/${jobId}`);
  return { ok: true };
}
