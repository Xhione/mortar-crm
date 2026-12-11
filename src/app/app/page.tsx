import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowUpRight, CalendarClock, FileClock, Inbox } from "lucide-react";
import { requireViewer, STAFF } from "@/auth";
import { Avatar, ButtonLink, Card, CardHead, Label, PageHeader, StagePill } from "@/components/ui";
import { RevenueChart } from "@/components/app/revenue-chart";
import { db } from "@/lib/db";
import { day } from "@/lib/demo-data";
import { docNumber, money } from "@/lib/money";
import { totalOf } from "@/lib/queries";
import { timeAgo, shortDate } from "@/lib/dates";
import { plural } from "@/lib/plural";

export const metadata: Metadata = { title: "Dashboard" };

const DAY = 86_400_000;

export default async function Dashboard() {
  const viewer = await requireViewer(STAFF);
  const today = day(0);
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const prevMonthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 1));
  const sixMonthsAgo = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 5, 1));

  const [paid, open, sentQuotes, leads, weekJobs, activity] = await Promise.all([
    db.invoice.findMany({ where: { status: "PAID", paidAt: { gte: sixMonthsAgo } }, select: { amountCents: true, paidAt: true } }),
    db.invoice.findMany({ where: { status: "SENT" }, include: { client: { select: { name: true } } }, orderBy: { dueDate: "asc" } }),
    db.quote.findMany({ where: { status: "SENT" }, include: { items: true, job: { select: { id: true, number: true, title: true, client: { select: { name: true } } } } }, orderBy: { sentAt: "asc" } }),
    db.job.findMany({ where: { stage: "LEAD" }, include: { client: { select: { name: true } } }, orderBy: { createdAt: "asc" } }),
    db.job.findMany({
      where: { startDate: { lte: new Date(today.getTime() + 6 * DAY) }, endDate: { gte: today }, stage: { in: ["SCHEDULED", "IN_PROGRESS"] } },
      include: { client: { select: { name: true } }, crew: { include: { user: { select: { name: true, color: true } } } } },
      orderBy: { startDate: "asc" },
    }),
    db.activity.findMany({ take: 9, orderBy: { createdAt: "desc" }, include: { user: { select: { name: true, color: true } }, job: { select: { id: true, number: true } } } }),
  ]);

  const sum = (xs: { amountCents: number }[]) => xs.reduce((s, x) => s + x.amountCents, 0);
  const thisMonth = sum(paid.filter((p) => p.paidAt! >= monthStart));
  const lastMonth = sum(paid.filter((p) => p.paidAt! >= prevMonthStart && p.paidAt! < monthStart));
  const overdue = open.filter((i) => i.dueDate < today);
  const pipeline = sentQuotes.reduce((s, q) => s + totalOf(q), 0);
  const staleQuotes = sentQuotes.filter((q) => q.sentAt && today.getTime() - q.sentAt.getTime() > 4 * DAY);
  const startingSoon = weekJobs.filter((j) => j.stage === "SCHEDULED" && j.startDate! <= new Date(today.getTime() + 3 * DAY));

  const months = Array.from({ length: 6 }, (_, i) => {
    const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 5 + i, 1));
    const end = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 4 + i, 1));
    return { label: start.toLocaleString("en-US", { month: "short", timeZone: "UTC" }), cents: sum(paid.filter((p) => p.paidAt! >= start && p.paidAt! < end)) };
  });

  const monthName = (d: Date) => d.toLocaleString("en-US", { month: "long", timeZone: "UTC" });
  const attention = [
    ...overdue.map((i) => ({ key: i.id, Icon: AlertTriangle, tone: "text-red", href: `/app/invoices?focus=${i.id}`, title: `${docNumber("INV", i.number)} is ${Math.round((today.getTime() - i.dueDate.getTime()) / DAY)} days overdue`, sub: `${i.client.name} · ${money(i.amountCents)}` })),
    ...staleQuotes.map((q) => ({ key: q.id, Icon: FileClock, tone: "text-amber", href: `/app/quotes/${q.id}`, title: `${docNumber("Q", q.number)} has no answer for ${Math.round((today.getTime() - q.sentAt!.getTime()) / DAY)} days`, sub: `${q.job.client.name} · ${money(totalOf(q))}` })),
    ...leads.map((j) => ({ key: j.id, Icon: Inbox, tone: "text-blue", href: `/app/jobs/${j.id}`, title: `New lead: ${j.title}`, sub: `${j.client.name} · waiting for a quote since ${shortDate(j.createdAt)}` })),
    ...startingSoon.map((j) => ({ key: j.id, Icon: CalendarClock, tone: "text-ink", href: `/app/jobs/${j.id}`, title: `${j.title} starts ${shortDate(j.startDate!)}`, sub: `${j.client.name} · ${j.crew.map((c) => c.user.name.split(" ")[0]).join(", ") || "no crew yet"}` })),
  ];

  return (
    <>
      <PageHeader kicker={today.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" })} title={`Good to see you, ${viewer.name.split(" ")[0]}`}>
        <ButtonLink href="/app/jobs/new" variant="orange">+ New job</ButtonLink>
      </PageHeader>

      <div className="grid grid-cols-2 gap-px border border-line bg-line xl:grid-cols-4">
        <Kpi label={`Collected in ${monthName(today)}`} value={money(thisMonth, true)} note={`${money(lastMonth, true)} in ${monthName(prevMonthStart)}`} />
        <Kpi label="Waiting to be paid" value={money(sum(open), true)} note={overdue.length ? `${money(sum(overdue), true)} overdue` : "nothing overdue"} bad={overdue.length > 0} />
        <Kpi label="Quotes out" value={money(pipeline, true)} note={`${sentQuotes.length} waiting for a signature`} />
        <Kpi label="On site this week" value={String(weekJobs.length)} note={`${leads.length} new lead${leads.length === 1 ? "" : "s"} to quote`} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <Card>
          <CardHead title="Payments received" hint="Last six months, paid invoices" />
          <RevenueChart months={months} />
        </Card>
        <Card>
          <CardHead title="Needs attention" hint={attention.length ? plural(attention.length, "thing") : "All clear"} />
          <ul className="divide-y divide-line">
            {attention.slice(0, 6).map((a) => (
              <li key={a.key}>
                <Link href={a.href} className="group flex items-start gap-3 px-5 py-3 hover:bg-paper">
                  <a.Icon className={`mt-0.5 size-4 shrink-0 ${a.tone}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{a.title}</span>
                    <span className="block truncate text-xs text-ink-soft">{a.sub}</span>
                  </span>
                  <ArrowUpRight className="size-4 text-ink-faint opacity-0 transition group-hover:opacity-100" />
                </Link>
              </li>
            ))}
            {!attention.length && <li className="px-5 py-8 text-center text-sm text-ink-soft">Nothing waiting on you. Nice.</li>}
          </ul>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <Card>
          <CardHead title="Crews this week" action={<Link href="/app/schedule" className="text-xs font-medium text-ink-soft hover:text-ink">Open schedule →</Link>} />
          <ul className="divide-y divide-line">
            {weekJobs.map((j) => (
              <li key={j.id}>
                <Link href={`/app/jobs/${j.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 hover:bg-paper">
                  <span className="w-28 font-mono text-xs text-ink-soft">
                    {shortDate(j.startDate!)} – {shortDate(j.endDate!)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{j.title}</span>
                    <span className="block truncate text-xs text-ink-soft">{j.client.name}</span>
                  </span>
                  <StagePill stage={j.stage} />
                  <span className="flex -space-x-1.5">
                    {j.crew.map((c) => (
                      <Avatar key={c.userId} name={c.user.name} color={c.user.color} size={24} />
                    ))}
                  </span>
                </Link>
              </li>
            ))}
            {!weekJobs.length && <li className="px-5 py-8 text-center text-sm text-ink-soft">No crews booked this week.</li>}
          </ul>
        </Card>
        <Card>
          <CardHead title="Latest activity" />
          <ol className="space-y-4 px-5 py-4">
            {activity.map((a) => (
              <li key={a.id} className="flex gap-3">
                {a.user ? <Avatar name={a.user.name} color={a.user.color} size={22} /> : <span className="grid size-[22px] shrink-0 place-items-center bg-orange-soft font-mono text-[10px] font-bold text-orange">C</span>}
                <div className="min-w-0 text-sm">
                  <p className="leading-snug">{a.text}</p>
                  <p className="mt-0.5 font-mono text-[10.5px] text-ink-faint">
                    {timeAgo(a.createdAt)}
                    {a.job && (
                      <>
                        {" · "}
                        <Link href={`/app/jobs/${a.job.id}`} className="hover:text-ink">
                          {docNumber("J", a.job.number)}
                        </Link>
                      </>
                    )}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </>
  );
}

function Kpi({ label, value, note, good, bad }: { label: string; value: string; note: string; good?: boolean; bad?: boolean }) {
  return (
    <div className="bg-panel px-4 py-4 sm:px-5 sm:py-5">
      <Label>{label}</Label>
      <p className="tabular mt-2 text-[24px] leading-none font-semibold tracking-[-0.03em] sm:text-[30px]">{value}</p>
      <p className={`mt-2 text-xs font-medium ${bad ? "text-red" : good ? "text-green" : "text-ink-soft"}`}>{note}</p>
    </div>
  );
}
