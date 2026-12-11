import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, FileDown, MapPin, Phone, Sparkles } from "lucide-react";
import { requireViewer } from "@/auth";
import { Avatar, Card, CardHead, Label, QuietLink, StagePill, StatusPill } from "@/components/ui";
import { ActionButton } from "@/components/app/action-button";
import { db } from "@/lib/db";
import { day } from "@/lib/demo-data";
import { inputDate, longDate, shortDate, timeAgo } from "@/lib/dates";
import { depositCents, docNumber, money } from "@/lib/money";
import { invoiceState, jobScope, mainQuote, totalOf } from "@/lib/queries";
import { canMove, STAGE_LABEL, type Stage } from "@/lib/stages";
import { moveJob } from "../actions";
import { createQuote } from "@/app/app/quotes/actions";
import { markPaid, sendInvoice } from "@/app/app/invoices/actions";
import { DetailsForm, InvoiceForm, NoteForm } from "./job-forms";
import { plural } from "@/lib/plural";

export const metadata: Metadata = { title: "Job" };

const FLOW: Stage[] = ["LEAD", "ESTIMATING", "SCHEDULED", "IN_PROGRESS", "COMPLETED", "CLOSED"];

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await requireViewer();
  const staff = viewer.role !== "CREW";
  const job = await db.job.findFirst({
    where: { id, ...jobScope(viewer) },
    include: {
      client: true,
      crew: { include: { user: true } },
      quotes: { include: { items: true }, orderBy: { createdAt: "desc" } },
      invoices: { orderBy: { createdAt: "asc" } },
      activity: { include: { user: { select: { name: true, color: true } } }, orderBy: { createdAt: "desc" }, take: 40 },
    },
  });
  if (!job) notFound();

  const today = day(0);
  const quote = mainQuote(job.quotes);
  const total = quote ? totalOf(quote) : 0;
  const billed = job.invoices.filter((i) => i.status !== "VOID").reduce((s, i) => s + i.amountCents, 0);
  const collected = job.invoices.filter((i) => i.status === "PAID").reduce((s, i) => s + i.amountCents, 0);
  const nextStages = [...FLOW, "LOST" as Stage].filter((s) => canMove(viewer.role, job.stage, s));
  const forward = FLOW[FLOW.indexOf(job.stage) + 1];

  const crewUsers = staff ? await db.user.findMany({ where: { role: "CREW" }, orderBy: { name: "asc" } }) : [];
  // Who is already booked elsewhere on overlapping days (a gentle warning in the crew picker)
  const clashes =
    staff && job.startDate
      ? await db.jobAssignment.findMany({
          where: { jobId: { not: job.id }, job: { stage: { in: ["SCHEDULED", "IN_PROGRESS"] }, startDate: { lte: job.endDate ?? job.startDate }, endDate: { gte: job.startDate } } },
          include: { job: { select: { number: true } } },
        })
      : [];

  const suggestions: { kind: "DEPOSIT" | "PROGRESS" | "FINAL"; label: string; cents: number }[] = [];
  if (quote?.status === "ACCEPTED") {
    const hasDeposit = job.invoices.some((i) => i.kind === "DEPOSIT" && i.status !== "VOID");
    if (!hasDeposit) suggestions.push({ kind: "DEPOSIT", label: `Deposit ${quote.depositPct}%`, cents: depositCents(total, quote.depositPct) });
    if (total - billed > 0) {
      suggestions.push({ kind: "PROGRESS", label: "Half of the rest", cents: Math.round((total - billed) / 2) });
      suggestions.push({ kind: "FINAL", label: "Balance", cents: total - billed });
    }
  }

  return (
    <>
      <QuietLink href={staff ? "/app/jobs" : "/app/schedule"}>← {staff ? "Jobs" : "My week"}</QuietLink>
      <div className="mt-3 mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <Label>{docNumber("J", job.number)}</Label>
            <StagePill stage={job.stage} />
          </div>
          <h1 className="mt-1.5 text-[28px] leading-tight font-semibold tracking-[-0.02em]">{job.title}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-soft">
            {staff ? (
              <Link href={`/app/clients/${job.client.id}`} className="font-medium text-ink hover:underline">
                {job.client.name}
              </Link>
            ) : (
              <span className="font-medium text-ink">{job.client.name}</span>
            )}
            <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(job.address)}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-ink">
              <MapPin className="size-3.5" /> {job.address}
            </a>
            {job.client.phone && (
              <a href={`tel:${job.client.phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-1 hover:text-ink">
                <Phone className="size-3.5" /> {job.client.phone}
              </a>
            )}
          </p>
        </div>
        {nextStages.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {forward && nextStages.includes(forward) && (
              <ActionButton action={moveJob.bind(null, job.id, forward)} variant="orange" size="md">
                {forward === "IN_PROGRESS" ? "Start job" : forward === "COMPLETED" ? "Mark completed" : `Move to ${STAGE_LABEL[forward]}`} →
              </ActionButton>
            )}
            {staff && job.stage !== "LOST" && job.stage !== "CLOSED" && (
              <ActionButton action={moveJob.bind(null, job.id, "LOST")} confirm="Mark this job as lost?" variant="paper" size="md">
                Mark lost
              </ActionButton>
            )}
            {staff && job.stage === "LOST" && (
              <ActionButton action={moveJob.bind(null, job.id, "LEAD")} variant="paper" size="md">
                Reopen as lead
              </ActionButton>
            )}
          </div>
        )}
      </div>

      {/* Progress along the stages */}
      <ol className="mb-8 grid grid-cols-6 gap-1" aria-label="Job progress">
        {FLOW.map((s, i) => {
          const done = job.stage !== "LOST" && FLOW.indexOf(job.stage) >= i;
          return (
            <li key={s} className="min-w-0">
              <span className={`block h-1.5 ${done ? (s === job.stage ? "bg-orange" : "bg-ink") : "bg-line"}`} />
              <span className={`mt-1.5 hidden truncate text-[11px] sm:block ${s === job.stage ? "font-semibold text-ink" : "text-ink-faint"}`}>{STAGE_LABEL[s]}</span>
            </li>
          );
        })}
      </ol>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          {staff && (
            <Card>
              <CardHead
                title="Quote"
                hint={quote ? `${docNumber("Q", quote.number)} · ${job.quotes.length > 1 ? `${job.quotes.length} versions` : "1 version"}` : "No quote yet"}
                action={quote && <StatusPill status={quote.status} />}
              />
              {quote ? (
                <div className="px-5 py-4">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <p className="tabular text-[32px] leading-none font-semibold tracking-[-0.03em]">{money(total)}</p>
                      <p className="mt-1.5 text-xs text-ink-soft">
                        {plural(quote.items.length, "line")} · tax on materials {(quote.taxBp / 100).toFixed(2)}%
                        {quote.status === "ACCEPTED" && quote.signedName && ` · signed by ${quote.signedName}${quote.decidedAt ? ` on ${shortDate(quote.decidedAt)}` : ""}`}
                        {quote.status === "SENT" && quote.sentAt && ` · sent ${timeAgo(quote.sentAt)}`}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a href={`/api/pdf/quote/${quote.id}`} className="btn h-8 bg-panel px-3 text-[13px]" target="_blank" rel="noreferrer">
                        <FileDown className="size-3.5" /> PDF
                      </a>
                      <Link href={`/app/quotes/${quote.id}`} className="btn h-8 bg-ink px-3 text-[13px] text-white">
                        {quote.status === "DRAFT" ? "Edit quote" : "Open quote"}
                      </Link>
                    </div>
                  </div>
                  {quote.status === "ACCEPTED" && total > 0 && (
                    <div className="mt-5">
                      <div className="flex h-2 overflow-hidden bg-line">
                        <span className="bg-green" style={{ width: `${Math.min(100, (collected / total) * 100)}%` }} />
                        <span className="bg-amber/60" style={{ width: `${Math.min(100, ((billed - collected) / total) * 100)}%` }} />
                      </div>
                      <p className="mt-1.5 flex flex-wrap gap-x-4 text-xs text-ink-soft">
                        <span>
                          <b className="text-green">{money(collected)}</b> collected
                        </span>
                        <span>
                          <b className="text-amber">{money(billed - collected)}</b> invoiced, unpaid
                        </span>
                        <span>
                          <b className="text-ink">{money(Math.max(0, total - billed))}</b> not invoiced yet
                        </span>
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-5">
                  <p className="max-w-sm text-sm text-ink-soft">Mortar reads the scope and drafts a quote from your price book: quantities from the sizes, prices from the book. You check it before it goes out.</p>
                  <ActionButton action={createQuote.bind(null, job.id)} variant="orange" size="md" pendingText="Drafting…">
                    <Sparkles className="size-4" /> Draft the quote
                  </ActionButton>
                </div>
              )}
            </Card>
          )}

          {staff && (
            <Card>
              <CardHead title="Invoices" hint={job.invoices.length ? `${money(collected)} of ${money(billed)} paid` : "Nothing invoiced yet"} />
              {job.invoices.length > 0 && (
                <ul className="divide-y divide-line">
                  {job.invoices.map((inv) => (
                    <li key={inv.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
                      <span className="w-20 font-mono text-xs text-ink-soft">{docNumber("INV", inv.number)}</span>
                      <span className="min-w-0 flex-1 text-sm">
                        {inv.kind === "DEPOSIT" ? "Deposit" : inv.kind === "PROGRESS" ? "Progress payment" : "Final payment"}
                        <span className="block text-xs text-ink-faint">{inv.status === "PAID" && inv.paidAt ? `Paid ${shortDate(inv.paidAt)}` : `Due ${shortDate(inv.dueDate)}`}</span>
                      </span>
                      <span className="tabular text-sm font-semibold">{money(inv.amountCents)}</span>
                      <StatusPill status={invoiceState(inv, today)} />
                      <span className="flex gap-2">
                        {inv.status === "DRAFT" && <ActionButton action={sendInvoice.bind(null, inv.id)}>Send</ActionButton>}
                        {inv.status === "SENT" && (
                          <ActionButton action={markPaid.bind(null, inv.id)} confirm={`Record ${money(inv.amountCents)} as paid (cash or check)?`}>
                            Mark paid
                          </ActionButton>
                        )}
                        <a href={`/api/pdf/invoice/${inv.id}`} target="_blank" rel="noreferrer" className="grid size-8 place-items-center border border-line text-ink-soft hover:border-ink hover:text-ink" aria-label="Invoice PDF">
                          <FileDown className="size-3.5" />
                        </a>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {quote?.status === "ACCEPTED" ? (
                <InvoiceForm jobId={job.id} suggestions={suggestions} dueDefault={inputDate(day(14))} />
              ) : (
                <p className="px-5 py-4 text-sm text-ink-soft">Invoices open up once the client accepts the quote. The deposit invoice is then sent for you.</p>
              )}
            </Card>
          )}

          {!staff && (
            <Card>
              <CardHead title="Scope of work" />
              <p className="px-5 py-4 text-[15px] leading-relaxed whitespace-pre-line">{job.description}</p>
              {quote?.status === "ACCEPTED" && (
                <div className="border-t border-line px-5 py-4">
                  <Label>What we are installing</Label>
                  <ul className="mt-2 space-y-1 text-sm">
                    {quote.items
                      .filter((i) => i.kind !== "OTHER")
                      .map((i) => (
                        <li key={i.id} className="flex justify-between gap-4">
                          <span>{i.description}</span>
                          <span className="font-mono text-xs text-ink-soft">
                            {i.qty / 100} {i.unit}
                          </span>
                        </li>
                      ))}
                  </ul>
                </div>
              )}
            </Card>
          )}

          <Card>
            <CardHead title="Notes and history" hint="Everything that happened on this job" />
            <NoteForm jobId={job.id} crew={!staff} />
            <ol className="space-y-4 px-5 py-4">
              {job.activity
                .filter((a) => staff || !["payment", "invoice", "quote", "accepted", "declined"].includes(a.kind))
                .map((a) => (
                  <li key={a.id} className="flex gap-3">
                    {a.user ? <Avatar name={a.user.name} color={a.user.color} size={24} /> : <span className="grid size-6 shrink-0 place-items-center bg-orange-soft font-mono text-[10px] font-bold text-orange">C</span>}
                    <div className="min-w-0 text-sm">
                      <p className={a.kind === "note" ? "leading-relaxed" : "text-ink-soft"}>{a.text}</p>
                      <p className="mt-0.5 font-mono text-[10.5px] text-ink-faint">
                        {a.user?.name ?? "Client"} · {timeAgo(a.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHead title={staff ? "Details" : "When and who"} />
            {staff ? (
              <div className="p-5">
                <DetailsForm
                  jobId={job.id}
                  job={{ title: job.title, address: job.address, description: job.description, startDate: inputDate(job.startDate), endDate: inputDate(job.endDate), crewIds: job.crew.map((c) => c.userId) }}
                  crew={crewUsers.map((u) => {
                    const other = clashes.find((c) => c.userId === u.id);
                    return { id: u.id, name: u.name, color: u.color, busy: other ? `J-${other.job.number}` : null };
                  })}
                />
              </div>
            ) : (
              <dl className="grid gap-4 p-5 text-sm">
                <div>
                  <Label>Dates</Label>
                  <dd className="mt-1 font-medium">{job.startDate ? `${longDate(job.startDate)} – ${longDate(job.endDate ?? job.startDate)}` : "Not booked yet"}</dd>
                </div>
                <div>
                  <Label>Crew</Label>
                  <dd className="mt-2 flex flex-wrap gap-3">
                    {job.crew.map((c) => (
                      <span key={c.userId} className="flex items-center gap-2">
                        <Avatar name={c.user.name} color={c.user.color} size={24} /> {c.user.name}
                      </span>
                    ))}
                  </dd>
                </div>
                {job.client.notes && (
                  <div>
                    <Label>About the client</Label>
                    <dd className="mt-1 text-ink-soft">{job.client.notes}</dd>
                  </div>
                )}
              </dl>
            )}
          </Card>
          {staff && (
            <Card className="p-5">
              <Label>Client portal</Label>
              <p className="mt-2 text-sm text-ink-soft">{job.client.name.split(" ")[0]} follows this job, signs quotes and pays invoices from a private link. No account needed.</p>
              <Link href={`/portal/${job.client.portalToken}`} target="_blank" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-blue hover:underline">
                Open the client&apos;s view <ExternalLink className="size-3.5" />
              </Link>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
