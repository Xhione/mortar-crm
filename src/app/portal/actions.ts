"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { markInvoicePaid, onQuoteAccepted } from "@/lib/billing";
import { docNumber } from "@/lib/money";
import { log } from "@/lib/queries";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { stripe } from "@/lib/stripe";

// Everything here is reached from the client's private portal link. The token is the only key,
// so every action re-checks that the quote or invoice belongs to that token's client.

export type SignState = { error?: string };

async function limited(scope: string) {
  return !rateLimit(`portal:${scope}:${clientIp(await headers())}`, 20, 10 * 60_000).ok;
}

async function quoteFor(token: string, quoteId: string) {
  const quote = await db.quote.findFirst({ where: { id: quoteId, job: { client: { portalToken: token } } }, include: { job: { include: { client: true } } } });
  if (!quote) throw new Error("This quote is not available");
  return quote;
}

const signSchema = z.object({ name: z.string().trim().min(3, "Type your full name to sign").max(80), agree: z.literal("on", { error: "Tick the box to agree to the quote" }) });

export async function acceptQuote(token: string, quoteId: string, _prev: SignState, form: FormData): Promise<SignState> {
  if (await limited("sign")) return { error: "Too many attempts. Try again in a few minutes." };
  const parsed = signSchema.safeParse({ name: form.get("name"), agree: form.get("agree") ?? undefined });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const quote = await quoteFor(token, quoteId);
  if (quote.status !== "SENT") return { error: "This quote can no longer be signed." };
  if (quote.validUntil && quote.validUntil.getTime() + 86_400_000 < Date.now()) return { error: "This quote has expired. Ask us for a fresh one." };
  await db.quote.update({ where: { id: quoteId }, data: { status: "ACCEPTED", signedName: parsed.data.name, decidedAt: new Date() } });
  // Other open versions of the same job are no longer needed
  await db.quote.updateMany({ where: { jobId: quote.jobId, id: { not: quoteId }, status: "SENT" }, data: { status: "DECLINED", decidedAt: new Date() } });
  await log({ kind: "accepted", text: `${quote.job.client.name} accepted quote ${docNumber("Q", quote.number)} and signed as “${parsed.data.name}”`, jobId: quote.jobId, clientId: quote.job.clientId });
  await onQuoteAccepted(quoteId);
  revalidatePath(`/portal/${token}`, "layout");
  redirect(`/portal/${token}?signed=1`);
}

export async function declineQuote(token: string, quoteId: string, form: FormData) {
  if (await limited("decline")) return;
  const quote = await quoteFor(token, quoteId);
  if (quote.status !== "SENT") return;
  const reason = String(form.get("reason") ?? "").trim().slice(0, 300);
  await db.quote.update({ where: { id: quoteId }, data: { status: "DECLINED", decidedAt: new Date() } });
  const open = await db.quote.count({ where: { jobId: quote.jobId, status: { in: ["SENT", "ACCEPTED"] } } });
  if (!open) await db.job.update({ where: { id: quote.jobId }, data: { stage: "LOST" } });
  await log({ kind: "declined", text: `${quote.job.client.name} declined quote ${docNumber("Q", quote.number)}${reason ? `: “${reason}”` : ""}`, jobId: quote.jobId, clientId: quote.job.clientId });
  revalidatePath(`/portal/${token}`, "layout");
  redirect(`/portal/${token}`);
}

async function invoiceFor(token: string, invoiceId: string) {
  const inv = await db.invoice.findFirst({ where: { id: invoiceId, client: { portalToken: token } }, include: { client: true, job: true } });
  if (!inv) throw new Error("This invoice is not available");
  return inv;
}

/** Stripe Checkout when a test key is set, otherwise the built-in demo payment page. */
export async function payInvoice(token: string, invoiceId: string) {
  if (await limited("pay")) throw new Error("Too many attempts. Try again in a few minutes.");
  const inv = await invoiceFor(token, invoiceId);
  if (inv.status !== "SENT") redirect(`/portal/${token}`);
  const s = stripe();
  if (!s) redirect(`/portal/${token}/pay/${inv.id}`);
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const session = await s.checkout.sessions.create({
    mode: "payment",
    line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: inv.amountCents, product_data: { name: `${docNumber("INV", inv.number)} · ${inv.description}`.slice(0, 120) } } }],
    customer_email: inv.client.email || undefined,
    metadata: { invoiceId: inv.id },
    success_url: `${site}/portal/${token}?paid=${inv.id}`,
    cancel_url: `${site}/portal/${token}`,
  });
  await db.invoice.update({ where: { id: inv.id }, data: { stripeSessionId: session.id } });
  redirect(session.url!);
}

/** Demo only: records the payment without any card details. */
export async function demoPay(token: string, invoiceId: string) {
  if (process.env.DEMO_MODE !== "true" || stripe()) throw new Error("Demo payments are off");
  if (await limited("demo-pay")) throw new Error("Too many attempts. Try again in a few minutes.");
  const inv = await invoiceFor(token, invoiceId);
  await markInvoicePaid(inv.id, "online, demo payment");
  revalidatePath(`/portal/${token}`, "layout");
  redirect(`/portal/${token}?paid=${inv.id}`);
}
