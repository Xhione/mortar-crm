import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, FileDown } from "lucide-react";
import { requireViewer, STAFF } from "@/auth";
import { Label, QuietLink, StatusPill } from "@/components/ui";
import { ActionButton } from "@/components/app/action-button";
import { QuoteDocument } from "@/components/quote-document";
import { db } from "@/lib/db";
import { inputDate, longDate, timeAgo } from "@/lib/dates";
import { deleteQuote, reopenQuote } from "../actions";
import { QuoteEditor } from "./quote-editor";

export const metadata: Metadata = { title: "Quote" };

export default async function QuotePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ q?: string }> }) {
  await requireViewer(STAFF);
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const quote = await db.quote.findUnique({ where: { id }, include: { items: { orderBy: { position: "asc" } }, job: { include: { client: true } } } });
  if (!quote) notFound();

  let questions: string[] = [];
  try {
    const parsed = sp.q ? JSON.parse(sp.q) : [];
    if (Array.isArray(parsed)) questions = parsed.filter((x) => typeof x === "string").slice(0, 4);
  } catch {}

  const draft = quote.status === "DRAFT";
  const book = draft ? await db.priceItem.findMany({ orderBy: [{ trade: "asc" }, { name: "asc" }] }) : [];

  return (
    <>
      <QuietLink href={`/app/jobs/${quote.jobId}`}>
        ← J-{quote.job.number} {quote.job.title}
      </QuietLink>
      <div className="mt-3 mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <Label>Quote Q-{quote.number}</Label>
            <StatusPill status={quote.status} />
          </div>
          <h1 className="mt-1.5 text-[28px] leading-tight font-semibold tracking-[-0.02em]">{quote.job.client.name}</h1>
          <p className="text-sm text-ink-soft">
            {quote.status === "SENT" && quote.sentAt && `Sent ${timeAgo(quote.sentAt)}, waiting for an answer.`}
            {quote.status === "ACCEPTED" && `Accepted${quote.signedName ? ` and signed by ${quote.signedName}` : ""}${quote.decidedAt ? ` on ${longDate(quote.decidedAt)}` : ""}.`}
            {quote.status === "DECLINED" && `Declined${quote.decidedAt ? ` on ${longDate(quote.decidedAt)}` : ""}.`}
            {draft && "Draft: only your team can see it."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/api/pdf/quote/${quote.id}`} target="_blank" rel="noreferrer" className="btn h-10 bg-panel px-4 text-sm">
            <FileDown className="size-4" /> PDF
          </a>
          {quote.status === "SENT" && (
            <>
              <Link href={`/portal/${quote.job.client.portalToken}`} target="_blank" className="btn h-10 bg-panel px-4 text-sm">
                Client view <ExternalLink className="size-4" />
              </Link>
              <ActionButton action={reopenQuote.bind(null, quote.id)} confirm="Take the quote back to change it? The client will not see it until you send it again." size="md">
                Edit again
              </ActionButton>
            </>
          )}
          {draft && (
            <ActionButton action={deleteQuote.bind(null, quote.id)} confirm="Delete this draft quote?" size="md">
              Delete draft
            </ActionButton>
          )}
        </div>
      </div>

      {draft ? (
        <QuoteEditor
          quoteId={quote.id}
          jobDescription={quote.job.description}
          questions={questions}
          book={book.map((b) => ({ id: b.id, name: b.name, kind: b.kind, unit: b.unit, unitCents: b.unitCents, trade: b.trade }))}
          initial={{ items: quote.items, notes: quote.notes, taxBp: quote.taxBp, depositPct: quote.depositPct, validUntil: inputDate(quote.validUntil) }}
        />
      ) : (
        <div className="max-w-4xl">
          <QuoteDocument q={{ ...quote, client: quote.job.client }} />
          {quote.signedName && (
            <p className="mt-4 border-l-2 border-green pl-3 text-sm text-ink-soft">
              Signed online as <span className="font-semibold text-ink italic">{quote.signedName}</span>
              {quote.decidedAt && ` · ${longDate(quote.decidedAt)}`}
            </p>
          )}
        </div>
      )}
    </>
  );
}
