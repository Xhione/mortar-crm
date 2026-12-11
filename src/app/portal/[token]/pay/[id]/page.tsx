import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Label } from "@/components/ui";
import { db } from "@/lib/db";
import { docNumber, money } from "@/lib/money";
import { stripe } from "@/lib/stripe";
import { demoPay } from "@/app/portal/actions";

// Demo stand-in for Stripe Checkout. It never asks for card details: one button records the payment.
export default async function DemoPayPage({ params }: { params: Promise<{ token: string; id: string }> }) {
  const { token, id } = await params;
  if (process.env.DEMO_MODE !== "true" || stripe()) notFound();
  const inv = await db.invoice.findFirst({ where: { id, client: { portalToken: token } }, include: { job: { select: { title: true } } } });
  if (!inv) notFound();
  if (inv.status !== "SENT") redirect(`/portal/${token}`);
  return (
    <div className="mx-auto max-w-md">
      <Link href={`/portal/${token}`} className="text-sm font-medium text-ink-soft hover:text-ink">
        ← Back
      </Link>
      <div className="mt-4 border-[1.5px] border-ink bg-panel shadow-[4px_4px_0_var(--color-ink)]">
        <div className="border-b border-line p-6">
          <Label>Pay {docNumber("INV", inv.number)}</Label>
          <p className="mt-2 text-sm text-ink-soft">{inv.description}</p>
          <p className="tabular mt-4 text-[40px] leading-none font-semibold tracking-[-0.03em]">{money(inv.amountCents)}</p>
        </div>
        <div className="space-y-4 p-6">
          <p className="flex gap-2 bg-orange-soft p-3 text-sm">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-orange" />
            This is the demo. In the live app this button opens Stripe Checkout (card, Apple Pay, Google Pay), and the invoice is marked paid by Stripe&apos;s webhook.
          </p>
          <form action={demoPay.bind(null, token, inv.id)}>
            <button className="btn h-12 w-full bg-ink text-[15px] text-white">Simulate a successful payment</button>
          </form>
        </div>
      </div>
    </div>
  );
}
