import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { Viewer } from "@/auth";
import { db } from "@/lib/db";
import { quoteTotals } from "@/lib/money";

type ItemLike = { kind: "LABOR" | "MATERIAL" | "OTHER"; qty: number; unitCents: number };
export const totalOf = (q: { taxBp: number; items: ItemLike[] }) => quoteTotals(q.items, q.taxBp).total;

/** Crew only ever see jobs they are assigned to. */
export const jobScope = (viewer: Viewer): Prisma.JobWhereInput => (viewer.role === "CREW" ? { crew: { some: { userId: viewer.id } } } : {});

export async function log(entry: { kind: string; text: string; jobId?: string; clientId?: string; userId?: string }) {
  await db.activity.create({ data: entry });
}

/** Next free document number (J-1048, Q-2048, INV-3024). */
export async function nextNumber(model: "job" | "quote" | "invoice", tx: Prisma.TransactionClient = db) {
  const base = { job: 1000, quote: 2000, invoice: 3000 }[model];
  const agg =
    model === "job" ? await tx.job.aggregate({ _max: { number: true } }) : model === "quote" ? await tx.quote.aggregate({ _max: { number: true } }) : await tx.invoice.aggregate({ _max: { number: true } });
  return Math.max(base, agg._max.number ?? base) + 1;
}

/** The quote that counts for a job: the accepted one, else the newest. */
export function mainQuote<Q extends { status: string; createdAt: Date }>(quotes: Q[]): Q | undefined {
  return quotes.find((q) => q.status === "ACCEPTED") ?? [...quotes].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
}

export const isOverdue = (inv: { status: string; dueDate: Date }, today: Date) => inv.status === "SENT" && inv.dueDate < today;
export const invoiceState = (inv: { status: string; dueDate: Date }, today: Date) => (isOverdue(inv, today) ? "OVERDUE" : inv.status);
