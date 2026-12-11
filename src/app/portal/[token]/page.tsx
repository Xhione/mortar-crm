import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, FileDown, FileSignature, Receipt } from "lucide-react";
import { Label, StatusPill } from "@/components/ui";
import { db } from "@/lib/db";
import { day } from "@/lib/demo-data";
import { longDate, shortDate } from "@/lib/dates";
import { docNumber, money } from "@/lib/money";
import { invoiceState, totalOf } from "@/lib/queries";
import type { Stage } from "@/lib/stages";
import { PayButton } from "./pay-button";

const STEPS: { stage: Stage; label: string }[] = [
  { stage: "ESTIMATING", label: "Quote" },
  { stage: "SCHEDULED", label: "Booked" },
  { stage: "IN_PROGRESS", label: "Work started" },
  { stage: "COMPLETED", label: "Finished" },
  { stage: "CLOSED", label: "All paid" },
];
const ORDER: Stage[] = ["LEAD", "ESTIMATING", "SCHEDULED", "IN_PROGRESS", "COMPLETED", "CLOSED"];

export default async function PortalPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ signed?: string; paid?: string }> }) {
  const [{ token }, sp] = await Promise.all([params, searchParams]);
  const client = await db.client.findUnique({
    where: { portalToken: token },
    include: {
      jobs: {
        where: { stage: { not: "LOST" } },
        include: { quotes: { where: { status: { not: "DRAFT" } }, include: { items: true }, orderBy: { createdAt: "desc" } }, crew: { include: { user: { select: { name: true } } } } },
        orderBy: { createdAt: "desc" },
      },
      invoices: { where: { status: { in: ["SENT", "PAID"] } }, include: { job: { select: { title: true } } }, orderBy: { dueDate: "asc" } },
    },
  });
  if (!client) notFound();
  const today = day(0);
  const openQuotes = client.jobs.flatMap((j) => j.quotes.filter((q) => q.status === "SENT").map((q) => ({ ...q, job: j })));
  const openInvoices = client.invoices.filter((i) => i.status === "SENT");
  const paidInvoice = sp.paid ? client.invoices.find((i) => i.id === sp.paid) : undefined;

  return (
    <>
      <p className="text-sm text-ink-soft">Hi {client.name.split(" ")[0]},</p>
      <h1 className="mt-1 text-[clamp(28px,5vw,40px)] leading-[1.05] font-semibold tracking-[-0.03em]">
        {openQuotes.length + openInvoices.length > 1 ? "A couple of things need you." : openQuotes.length + openInvoices.length === 1 ? "One thing needs you." : "You are all set."}
      </h1>

      {sp.signed && (
        <p className="mt-6 flex items-start gap-2 border border-green/30 bg-[#e6f6ec] px-4 py-3 text-sm">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-green" /> Thank you, the quote is signed. We sent the deposit invoice below: once it is paid, your dates are locked in.
        </p>
      )}
      {paidInvoice && (
        <p className="mt-6 flex items-start gap-2 border border-green/30 bg-[#e6f6ec] px-4 py-3 text-sm">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-green" /> Payment of {money(paidInvoice.amountCents)} received for {docNumber("INV", paidInvoice.number)}. Thank you!
        </p>
      )}

      {(openQuotes.length > 0 || openInvoices.length > 0) && (
        <section className="mt-8 space-y-3">
          <Label>Waiting for you</Label>
          {openQuotes.map((q) => (
            <div key={q.id} className="flex flex-wrap items-center gap-4 border-[1.5px] border-ink bg-panel p-5 shadow-[3px_3px_0_var(--color-ink)]">
              <span className="grid size-11 place-items-center bg-orange text-white">
                <FileSignature className="size-5" />
              </span>
              <div className="min-w-0 flex-1 basis-52">
                <p className="font-semibold">Quote for {q.job.title}</p>
                <p className="text-sm text-ink-soft">
                  {docNumber("Q", q.number)} · {money(totalOf(q))}
                  {q.validUntil && ` · valid until ${shortDate(q.validUntil)}`}
                </p>
              </div>
              <Link href={`/portal/${token}/quote/${q.id}`} className="btn h-11 bg-orange px-5 text-white">
                Review and sign
              </Link>
            </div>
          ))}
          {openInvoices.map((inv) => {
            const late = invoiceState(inv, today) === "OVERDUE";
            return (
              <div key={inv.id} className="flex flex-wrap items-center gap-4 border-[1.5px] border-ink bg-panel p-5 shadow-[3px_3px_0_var(--color-ink)]">
                <span className={`grid size-11 place-items-center text-white ${late ? "bg-red" : "bg-ink"}`}>
                  <Receipt className="size-5" />
                </span>
                <div className="min-w-0 flex-1 basis-52">
                  <p className="font-semibold">{inv.description.split(":")[0]} for {inv.job.title}</p>
                  <p className={`text-sm ${late ? "font-medium text-red" : "text-ink-soft"}`}>
                    {docNumber("INV", inv.number)} · {late ? `was due ${shortDate(inv.dueDate)}` : `due ${shortDate(inv.dueDate)}`}
                  </p>
                </div>
                <span className="tabular text-xl font-semibold">{money(inv.amountCents)}</span>
                <PayButton token={token} invoiceId={inv.id} />
              </div>
            );
          })}
        </section>
      )}

      <section className="mt-10">
        <Label>Your projects</Label>
        <div className="mt-3 space-y-4">
          {client.jobs.map((j) => {
            const at = ORDER.indexOf(j.stage);
            const accepted = j.quotes.find((q) => q.status === "ACCEPTED");
            return (
              <article key={j.id} className="border border-line bg-panel">
                <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
                  <div>
                    <h2 className="text-lg font-semibold">{j.title}</h2>
                    <p className="text-sm text-ink-soft">
                      {j.startDate ? `${longDate(j.startDate)} – ${longDate(j.endDate ?? j.startDate)}` : j.stage === "LEAD" ? "We are preparing your quote" : "Dates to be agreed"}
                      {j.crew.length > 0 && ` · crew: ${j.crew.map((c) => c.user.name.split(" ")[0]).join(" & ")}`}
                    </p>
                  </div>
                  {accepted && (
                    <a href={`/api/pdf/quote/${accepted.id}?t=${token}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-sm font-medium text-blue hover:underline">
                      <FileDown className="size-4" /> Signed quote
                    </a>
                  )}
                </div>
                <ol className="mt-5 grid grid-cols-5 gap-1 px-5 pb-5">
                  {STEPS.map((s) => {
                    const done = at >= ORDER.indexOf(s.stage);
                    const now = j.stage === s.stage && j.stage !== "CLOSED";
                    return (
                      <li key={s.stage}>
                        <span className={`block h-1.5 ${now ? "bg-orange" : j.stage === "CLOSED" ? "bg-green" : done ? "bg-ink" : "bg-line"}`} />
                        <span className={`mt-1.5 block text-[11px] sm:text-xs ${now ? "font-semibold" : done ? "text-ink" : "text-ink-faint"}`}>{s.label}</span>
                      </li>
                    );
                  })}
                </ol>
              </article>
            );
          })}
        </div>
      </section>

      {client.invoices.some((i) => i.status === "PAID") && (
        <section className="mt-10">
          <Label>Payments</Label>
          <ul className="mt-3 divide-y divide-line border border-line bg-panel">
            {client.invoices
              .filter((i) => i.status === "PAID")
              .sort((a, b) => (b.paidAt?.getTime() ?? 0) - (a.paidAt?.getTime() ?? 0))
              .map((inv) => (
                <li key={inv.id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 px-5 py-3 text-sm sm:flex">
                  <span className="col-span-2 flex min-w-0 items-baseline gap-3 sm:flex-1">
                    <span className="shrink-0 font-mono text-xs text-ink-soft">{docNumber("INV", inv.number)}</span>
                    <span className="min-w-0">{inv.description}</span>
                  </span>
                  <span className="justify-self-start">
                    <StatusPill status="PAID" />
                  </span>
                  <span className="flex items-center gap-4">
                    <span className="tabular font-semibold">{money(inv.amountCents)}</span>
                    <a href={`/api/pdf/invoice/${inv.id}?t=${token}`} target="_blank" rel="noreferrer" className="text-ink-soft hover:text-ink" aria-label={`Receipt for ${docNumber("INV", inv.number)}`}>
                      <FileDown className="size-4" />
                    </a>
                  </span>
                </li>
              ))}
          </ul>
        </section>
      )}
    </>
  );
}
