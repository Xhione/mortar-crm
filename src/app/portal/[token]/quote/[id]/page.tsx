import Link from "next/link";
import { notFound } from "next/navigation";
import { FileDown } from "lucide-react";
import { QuoteDocument } from "@/components/quote-document";
import { StatusPill } from "@/components/ui";
import { db } from "@/lib/db";
import { longDate } from "@/lib/dates";
import { depositCents, quoteTotals } from "@/lib/money";
import { SignForm } from "./sign-form";

export default async function PortalQuote({ params }: { params: Promise<{ token: string; id: string }> }) {
  const { token, id } = await params;
  const quote = await db.quote.findFirst({
    where: { id, status: { not: "DRAFT" }, job: { client: { portalToken: token } } },
    include: { items: { orderBy: { position: "asc" } }, job: { include: { client: true } } },
  });
  if (!quote) notFound();
  const total = quoteTotals(quote.items, quote.taxBp).total;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/portal/${token}`} className="text-sm font-medium text-ink-soft hover:text-ink">
          ← Back
        </Link>
        <div className="flex items-center gap-3">
          <StatusPill status={quote.status} />
          <a href={`/api/pdf/quote/${quote.id}?t=${token}`} target="_blank" rel="noreferrer" className="btn h-9 bg-panel px-3 text-sm">
            <FileDown className="size-4" /> PDF
          </a>
        </div>
      </div>
      <QuoteDocument q={{ ...quote, client: quote.job.client }} />
      <div className="mt-8 max-w-lg">
        {quote.status === "SENT" && <SignForm token={token} quoteId={quote.id} total={total} deposit={depositCents(total, quote.depositPct)} />}
        {quote.status === "ACCEPTED" && (
          <p className="border-l-2 border-green pl-3 text-sm text-ink-soft">
            Signed as <span className="font-semibold text-ink italic">{quote.signedName}</span>
            {quote.decidedAt && ` on ${longDate(quote.decidedAt)}`}. Thank you!
          </p>
        )}
        {quote.status === "DECLINED" && <p className="text-sm text-ink-soft">You declined this quote. Call us if you change your mind.</p>}
      </div>
    </>
  );
}
