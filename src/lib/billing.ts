import "server-only";
import { db } from "@/lib/db";
import { day } from "@/lib/demo-data";
import { depositCents, docNumber, money, quoteTotals } from "@/lib/money";
import { log, nextNumber } from "@/lib/queries";

/**
 * Marks an invoice paid (Stripe webhook, demo payment or "mark paid" in the office).
 * Safe to call twice. Closes the job when it is completed and fully paid.
 */
export async function markInvoicePaid(invoiceId: string, via: string, userId?: string) {
  const inv = await db.invoice.findUnique({ where: { id: invoiceId } });
  if (!inv || inv.status === "PAID" || inv.status === "VOID") return inv;
  const paid = await db.invoice.update({ where: { id: invoiceId }, data: { status: "PAID", paidAt: new Date() } });
  await log({ kind: "payment", text: `Payment received: ${money(inv.amountCents)} for ${docNumber("INV", inv.number)} (${via})`, jobId: inv.jobId, clientId: inv.clientId, userId });

  const job = await db.job.findUnique({ where: { id: inv.jobId }, include: { invoices: true, quotes: { where: { status: "ACCEPTED" }, include: { items: true } } } });
  const quote = job?.quotes[0];
  if (job && quote && job.stage === "COMPLETED") {
    const total = quoteTotals(quote.items, quote.taxBp).total;
    const collected = job.invoices.filter((i) => i.status === "PAID").reduce((s, i) => s + i.amountCents, 0);
    if (collected >= total) {
      await db.job.update({ where: { id: job.id }, data: { stage: "CLOSED" } });
      await log({ kind: "stage", text: "Fully paid: job closed", jobId: job.id, clientId: job.clientId });
    }
  }
  return paid;
}

/** After a client signs a quote: book the job and send the deposit invoice. */
export async function onQuoteAccepted(quoteId: string) {
  const quote = await db.quote.findUnique({ where: { id: quoteId }, include: { items: true, job: true } });
  if (!quote) return;
  const total = quoteTotals(quote.items, quote.taxBp).total;
  if (["LEAD", "ESTIMATING", "LOST"].includes(quote.job.stage)) await db.job.update({ where: { id: quote.jobId }, data: { stage: "SCHEDULED" } });
  const amount = depositCents(total, quote.depositPct);
  if (amount <= 0) return;
  const existing = await db.invoice.findFirst({ where: { jobId: quote.jobId, kind: "DEPOSIT", status: { not: "VOID" } } });
  if (existing) return;
  const number = await nextNumber("invoice");
  await db.invoice.create({
    data: {
      number,
      jobId: quote.jobId,
      clientId: quote.job.clientId,
      kind: "DEPOSIT",
      description: `Deposit (${quote.depositPct}%): J-${quote.job.number} ${quote.job.title}`,
      amountCents: amount,
      status: "SENT",
      sentAt: new Date(),
      dueDate: day(7),
    },
  });
  await log({ kind: "invoice", text: `Deposit invoice INV-${number} sent: ${money(amount)}`, jobId: quote.jobId, clientId: quote.job.clientId });
}
