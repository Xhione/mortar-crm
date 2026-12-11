import type { Metadata } from "next";
import Link from "next/link";
import { requireViewer, STAFF } from "@/auth";
import { Card, Empty, Label, PageHeader, StatusPill } from "@/components/ui";
import { db } from "@/lib/db";
import { shortDate, timeAgo } from "@/lib/dates";
import { money } from "@/lib/money";
import { totalOf } from "@/lib/queries";
import { plural } from "@/lib/plural";

export const metadata: Metadata = { title: "Quotes" };

const TABS = [
  { key: "open", label: "Open", where: { status: { in: ["DRAFT", "SENT"] } } },
  { key: "accepted", label: "Accepted", where: { status: "ACCEPTED" } },
  { key: "declined", label: "Declined", where: { status: "DECLINED" } },
  { key: "all", label: "All", where: {} },
] as const;

export default async function QuotesPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireViewer(STAFF);
  const { tab = "open" } = await searchParams;
  const current = TABS.find((t) => t.key === tab) ?? TABS[0];
  const [quotes, all] = await Promise.all([
    db.quote.findMany({ where: current.where as object, include: { items: true, job: { include: { client: { select: { name: true } } } } }, orderBy: { createdAt: "desc" } }),
    db.quote.findMany({ select: { status: true, taxBp: true, items: { select: { kind: true, qty: true, unitCents: true } } } }),
  ]);
  const decided = all.filter((q) => q.status === "ACCEPTED" || q.status === "DECLINED");
  const winRate = decided.length ? Math.round((decided.filter((q) => q.status === "ACCEPTED").length / decided.length) * 100) : 0;
  const out = all.filter((q) => q.status === "SENT");

  return (
    <>
      <PageHeader kicker="Sales" title="Quotes" />
      <div className="mb-6 grid gap-px border border-line bg-line sm:grid-cols-3">
        {[
          ["Waiting for a signature", money(out.reduce((s, q) => s + totalOf(q), 0), true), plural(out.length, "quote")],
          ["Win rate", `${winRate}%`, `${plural(decided.length, "quote")} decided`],
          ["Drafts", String(all.filter((q) => q.status === "DRAFT").length), "not sent yet"],
        ].map(([l, v, n]) => (
          <div key={l} className="bg-panel px-5 py-4">
            <Label>{l}</Label>
            <p className="tabular mt-1.5 text-2xl font-semibold tracking-[-0.02em]">{v}</p>
            <p className="text-xs text-ink-soft">{n}</p>
          </div>
        ))}
      </div>
      <nav className="mb-4 flex gap-1" aria-label="Filter quotes">
        {TABS.map((t) => (
          <Link key={t.key} href={`/app/quotes?tab=${t.key}`} aria-current={t.key === current.key ? "page" : undefined} className={`px-3 py-1.5 text-sm ${t.key === current.key ? "bg-ink text-white" : "text-ink-soft hover:bg-panel hover:text-ink"}`}>
            {t.label}
          </Link>
        ))}
      </nav>
      {quotes.length ? (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-line text-left">
                {["Quote", "Client and job", "Status", "Date", "Total"].map((h, i) => (
                  <th key={h} className={`px-5 py-2.5 ${i === 4 ? "text-right" : ""}`}>
                    <Label>{h}</Label>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {quotes.map((q) => (
                <tr key={q.id} className="hover:bg-paper">
                  <td className="px-5 py-3 font-mono text-xs">
                    <Link href={`/app/quotes/${q.id}`} className="hover:underline">
                      Q-{q.number}
                    </Link>
                  </td>
                  <td className="px-5 py-3">
                    <Link href={`/app/quotes/${q.id}`} className="font-medium hover:underline">
                      {q.job.client.name}
                    </Link>
                    <span className="block text-xs text-ink-soft">{q.job.title}</span>
                  </td>
                  <td className="px-5 py-3">
                    <StatusPill status={q.status} />
                  </td>
                  <td className="px-5 py-3 text-xs text-ink-soft">{q.status === "SENT" && q.sentAt ? `sent ${timeAgo(q.sentAt)}` : shortDate(q.decidedAt ?? q.createdAt)}</td>
                  <td className="tabular px-5 py-3 text-right font-semibold">{money(totalOf(q))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <Empty title="No quotes here" text="Quotes start from a job: open a lead and press “Draft the quote”." />
      )}
    </>
  );
}
