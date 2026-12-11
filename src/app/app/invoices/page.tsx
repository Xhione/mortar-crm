import type { Metadata } from "next";
import Link from "next/link";
import { FileDown } from "lucide-react";
import { requireViewer, STAFF } from "@/auth";
import { Card, Empty, Label, PageHeader, StatusPill } from "@/components/ui";
import { ActionButton } from "@/components/app/action-button";
import { db } from "@/lib/db";
import { day } from "@/lib/demo-data";
import { shortDate } from "@/lib/dates";
import { docNumber, money } from "@/lib/money";
import { invoiceState } from "@/lib/queries";
import { markPaid, sendInvoice, voidInvoice } from "./actions";

export const metadata: Metadata = { title: "Invoices" };

const TABS = ["open", "overdue", "paid", "drafts", "all"] as const;
type Tab = (typeof TABS)[number];
const DAY = 86_400_000;

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<{ tab?: string; focus?: string }> }) {
  await requireViewer(STAFF);
  const sp = await searchParams;
  const tab: Tab = TABS.includes(sp.tab as Tab) ? (sp.tab as Tab) : sp.focus ? "all" : "open";
  const today = day(0);
  const invoices = await db.invoice.findMany({
    include: { client: { select: { name: true, id: true } }, job: { select: { id: true, number: true, title: true } } },
    orderBy: [{ dueDate: "desc" }],
  });

  const open = invoices.filter((i) => i.status === "SENT");
  const overdue = open.filter((i) => i.dueDate < today);
  const paid90 = invoices.filter((i) => i.status === "PAID" && i.paidAt && i.paidAt >= day(-90));
  const avgDays = paid90.length ? Math.round(paid90.reduce((s, i) => s + (i.paidAt!.getTime() - (i.sentAt ?? i.createdAt).getTime()) / DAY, 0) / paid90.length) : 0;
  const sum = (xs: { amountCents: number }[]) => xs.reduce((s, x) => s + x.amountCents, 0);

  const list = invoices.filter((i) =>
    tab === "open" ? i.status === "SENT" : tab === "overdue" ? i.status === "SENT" && i.dueDate < today : tab === "paid" ? i.status === "PAID" : tab === "drafts" ? i.status === "DRAFT" : true,
  );
  if (tab === "open" || tab === "overdue") list.sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());

  // Ageing of open invoices, the way bookkeepers look at it
  const buckets = [
    { label: "Not due yet", items: open.filter((i) => i.dueDate >= today), tone: "bg-ink" },
    { label: "1–15 days late", items: overdue.filter((i) => today.getTime() - i.dueDate.getTime() <= 15 * DAY), tone: "bg-amber" },
    { label: "Over 15 days late", items: overdue.filter((i) => today.getTime() - i.dueDate.getTime() > 15 * DAY), tone: "bg-red" },
  ];
  const openTotal = sum(open) || 1;

  return (
    <>
      <PageHeader kicker="Money in" title="Invoices" />
      <div className="mb-6 grid gap-px border border-line bg-line lg:grid-cols-[1fr_1fr_1.4fr]">
        <div className="bg-panel px-5 py-4">
          <Label>Waiting to be paid</Label>
          <p className="tabular mt-1.5 text-2xl font-semibold tracking-[-0.02em]">{money(sum(open), true)}</p>
          <p className={`text-xs ${overdue.length ? "font-medium text-red" : "text-ink-soft"}`}>{overdue.length ? `${money(sum(overdue), true)} overdue` : "nothing overdue"}</p>
        </div>
        <div className="bg-panel px-5 py-4">
          <Label>Paid in the last 90 days</Label>
          <p className="tabular mt-1.5 text-2xl font-semibold tracking-[-0.02em]">{money(sum(paid90), true)}</p>
          <p className="text-xs text-ink-soft">clients pay in {avgDays} days on average</p>
        </div>
        <div className="bg-panel px-5 py-4">
          <Label>Open invoices by age</Label>
          <div className="mt-3 flex h-2.5 gap-0.5 overflow-hidden">
            {buckets.map((b) => (b.items.length ? <span key={b.label} className={b.tone} style={{ width: `${(sum(b.items) / openTotal) * 100}%` }} /> : null))}
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            {buckets.map((b) => (
              <li key={b.label} className="flex items-center gap-1.5 text-ink-soft">
                <span className={`size-2 ${b.tone}`} /> {b.label} <b className="tabular text-ink">{money(sum(b.items), true)}</b>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <nav className="mb-4 flex flex-wrap gap-1" aria-label="Filter invoices">
        {TABS.map((t) => (
          <Link key={t} href={`/app/invoices?tab=${t}`} aria-current={t === tab ? "page" : undefined} className={`px-3 py-1.5 text-sm capitalize ${t === tab ? "bg-ink text-white" : "text-ink-soft hover:bg-panel hover:text-ink"}`}>
            {t}
            {t === "overdue" && overdue.length > 0 && <span className="ml-1.5 bg-red px-1 font-mono text-[10px] text-white">{overdue.length}</span>}
          </Link>
        ))}
      </nav>

      {list.length ? (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-line text-left">
                {["Invoice", "Client and job", "Status", "Due", "Amount", ""].map((h, i) => (
                  <th key={i} className={`px-5 py-2.5 ${i === 4 ? "text-right" : ""}`}>
                    <Label>{h}</Label>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.map((inv) => {
                const state = invoiceState(inv, today);
                const late = state === "OVERDUE" ? Math.round((today.getTime() - inv.dueDate.getTime()) / DAY) : 0;
                return (
                  <tr key={inv.id} className={sp.focus === inv.id ? "bg-orange-soft" : "hover:bg-paper"}>
                    <td className="px-5 py-3 font-mono text-xs">{docNumber("INV", inv.number)}</td>
                    <td className="px-5 py-3">
                      <Link href={`/app/clients/${inv.client.id}`} className="font-medium hover:underline">
                        {inv.client.name}
                      </Link>
                      <Link href={`/app/jobs/${inv.job.id}`} className="block text-xs text-ink-soft hover:text-ink">
                        J-{inv.job.number} · {inv.kind === "DEPOSIT" ? "Deposit" : inv.kind === "PROGRESS" ? "Progress" : "Final"}
                      </Link>
                    </td>
                    <td className="px-5 py-3">
                      <StatusPill status={state} />
                    </td>
                    <td className={`px-5 py-3 text-xs ${late ? "font-medium text-red" : "text-ink-soft"}`}>
                      {inv.status === "PAID" && inv.paidAt ? `paid ${shortDate(inv.paidAt)}` : late ? `${late} days late` : shortDate(inv.dueDate)}
                    </td>
                    <td className="tabular px-5 py-3 text-right font-semibold">{money(inv.amountCents)}</td>
                    <td className="px-5 py-3">
                      <span className="flex justify-end gap-2">
                        {inv.status === "DRAFT" && <ActionButton action={sendInvoice.bind(null, inv.id)}>Send</ActionButton>}
                        {inv.status === "SENT" && (
                          <ActionButton action={markPaid.bind(null, inv.id)} confirm={`Record ${money(inv.amountCents)} as paid (cash or check)?`}>
                            Mark paid
                          </ActionButton>
                        )}
                        {(inv.status === "DRAFT" || inv.status === "SENT") && (
                          <ActionButton action={voidInvoice.bind(null, inv.id)} confirm="Void this invoice? It stays in the list, crossed out.">
                            Void
                          </ActionButton>
                        )}
                        <a href={`/api/pdf/invoice/${inv.id}`} target="_blank" rel="noreferrer" className="grid size-8 place-items-center border border-line text-ink-soft hover:border-ink hover:text-ink" aria-label={`PDF of ${docNumber("INV", inv.number)}`}>
                          <FileDown className="size-3.5" />
                        </a>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      ) : (
        <Empty title={tab === "overdue" ? "Nothing overdue" : "No invoices here"} text="Invoices are created from a job once its quote is accepted." />
      )}
    </>
  );
}
