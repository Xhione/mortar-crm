import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { requireViewer } from "@/auth";
import { Avatar, Card, Label, PageHeader, StagePill } from "@/components/ui";
import { db } from "@/lib/db";
import { day } from "@/lib/demo-data";
import { shortDate, weekStart, weekdayName } from "@/lib/dates";
import { jobScope } from "@/lib/queries";
import type { Stage } from "@/lib/stages";

export const metadata: Metadata = { title: "Schedule" };

const DAY = 86_400_000;
const BAR: Record<Stage, string> = {
  LEAD: "bg-[#eef1ff] border-blue text-ink",
  ESTIMATING: "bg-[#fff4e0] border-amber text-ink",
  SCHEDULED: "bg-[#efe9ff] border-[#6b3fd6] text-ink",
  IN_PROGRESS: "bg-orange-soft border-orange text-ink",
  COMPLETED: "bg-[#e6f6ec] border-green text-ink",
  CLOSED: "bg-[#ecebe6] border-ink-faint text-ink-soft",
  LOST: "bg-[#fdecec] border-red text-ink-soft",
};

type Bar = { id: string; number: number; title: string; client: string; address: string; stage: Stage; from: number; to: number; startsBefore: boolean; endsAfter: boolean };

/** Puts overlapping bars on separate lanes. */
function lanes(bars: Bar[]) {
  const out: Bar[][] = [];
  for (const b of [...bars].sort((a, b) => a.from - b.from)) {
    const lane = out.find((l) => l.every((x) => x.to < b.from || x.from > b.to));
    if (lane) lane.push(b);
    else out.push([b]);
  }
  return out;
}

export default async function SchedulePage({ searchParams }: { searchParams: Promise<{ w?: string }> }) {
  const viewer = await requireViewer();
  const crewView = viewer.role === "CREW";
  const offset = Math.max(-52, Math.min(52, Number((await searchParams).w) || 0));
  const today = day(0);
  const start = new Date(weekStart(today).getTime() + offset * 7 * DAY);
  const end = new Date(start.getTime() + 6 * DAY);
  const days = Array.from({ length: 7 }, (_, i) => new Date(start.getTime() + i * DAY));

  const [jobs, people] = await Promise.all([
    db.job.findMany({
      where: { ...jobScope(viewer), stage: { not: "LOST" }, startDate: { lte: end }, endDate: { gte: start } },
      include: { client: { select: { name: true } }, crew: true },
      orderBy: { startDate: "asc" },
    }),
    db.user.findMany({ where: crewView ? { id: viewer.id } : { role: "CREW" }, orderBy: { name: "asc" } }),
  ]);

  const toBar = (j: (typeof jobs)[number]): Bar => {
    const s = Math.max(0, Math.round((j.startDate!.getTime() - start.getTime()) / DAY));
    const e = Math.min(6, Math.round(((j.endDate ?? j.startDate)!.getTime() - start.getTime()) / DAY));
    return { id: j.id, number: j.number, title: j.title, client: j.client.name, address: j.address, stage: j.stage, from: s, to: e, startsBefore: j.startDate! < start, endsAfter: (j.endDate ?? j.startDate)! > end };
  };
  const rows = people.map((p) => ({ person: p, bars: jobs.filter((j) => j.crew.some((c) => c.userId === p.id)).map(toBar) }));
  const unassigned = crewView ? [] : jobs.filter((j) => !j.crew.length).map(toBar);
  const label = `${shortDate(start)} – ${shortDate(end)}`;
  const todayCol = Math.round((today.getTime() - start.getTime()) / DAY);

  return (
    <>
      <PageHeader kicker={crewView ? "Where you are this week" : "Crews"} title={crewView ? "My week" : "Schedule"}>
        <div className="flex items-center gap-1">
          <Link href={`/app/schedule?w=${offset - 1}`} className="grid size-10 place-items-center border border-line bg-panel hover:border-ink" aria-label="Previous week">
            <ChevronLeft className="size-4" />
          </Link>
          <Link href="/app/schedule" className={`grid h-10 place-items-center border px-3 text-sm ${offset === 0 ? "border-ink bg-ink text-white" : "border-line bg-panel hover:border-ink"}`}>
            This week
          </Link>
          <Link href={`/app/schedule?w=${offset + 1}`} className="grid size-10 place-items-center border border-line bg-panel hover:border-ink" aria-label="Next week">
            <ChevronRight className="size-4" />
          </Link>
        </div>
      </PageHeader>
      <p className="-mt-4 mb-5 font-mono text-sm text-ink-soft">{label}</p>

      {/* Desktop: crew × day grid */}
      <Card className="hidden overflow-hidden md:block">
        <div className="grid grid-cols-[180px_repeat(7,1fr)] border-b border-line">
          <div />
          {days.map((d, i) => (
            <div key={i} className={`border-l border-line px-2 py-2 text-center ${i === todayCol ? "bg-orange-soft" : i >= 5 ? "bg-paper" : ""}`}>
              <Label className={i === todayCol ? "text-orange" : ""}>{weekdayName(d)}</Label>
              <p className={`text-sm font-semibold ${i === todayCol ? "text-orange" : ""}`}>{d.getUTCDate()}</p>
            </div>
          ))}
        </div>
        {[...rows.map((r) => ({ key: r.person.id, head: r.person, bars: r.bars })), ...(unassigned.length ? [{ key: "none", head: null, bars: unassigned }] : [])].map((row) => {
          const ls = lanes(row.bars);
          return (
            <div key={row.key} className="relative grid grid-cols-[180px_repeat(7,1fr)] border-b border-line last:border-0">
              <div className="flex items-center gap-2.5 px-4 py-3">
                {row.head ? (
                  <>
                    <Avatar name={row.head.name} color={row.head.color} size={28} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{row.head.name}</p>
                      <p className="text-[11px] text-ink-faint">{row.bars.length ? `${row.bars.length} job${row.bars.length > 1 ? "s" : ""}` : "free this week"}</p>
                    </div>
                  </>
                ) : (
                  <p className="text-sm font-medium text-red">No crew yet</p>
                )}
              </div>
              {days.map((_, i) => (
                <div key={i} className={`border-l border-line ${i === todayCol ? "bg-orange-soft/60" : i >= 5 ? "bg-paper" : ""}`} style={{ gridColumn: i + 2, gridRow: `1 / span ${Math.max(1, ls.length)}` }} />
              ))}
              {ls.flatMap((lane, li) =>
                lane.map((b) => (
                  <Link
                    key={b.id + li}
                    href={`/app/jobs/${b.id}`}
                    title={`${b.title} · ${b.client}`}
                    className={`relative z-10 mx-1 my-1.5 block min-w-0 border-l-[3px] px-2 py-1.5 text-xs transition hover:shadow-[2px_2px_0_var(--color-ink)] ${BAR[b.stage]} ${b.startsBefore ? "ml-0" : ""} ${b.endsAfter ? "mr-0" : ""}`}
                    style={{ gridColumn: `${b.from + 2} / ${b.to + 3}`, gridRow: li + 1 }}
                  >
                    <span className="block truncate font-semibold">{b.title}</span>
                    <span className="block truncate text-[11px] text-ink-soft">
                      J-{b.number} · {b.client}
                    </span>
                  </Link>
                )),
              )}
              {!ls.length && <div style={{ gridColumn: "2 / 9", gridRow: 1 }} />}
            </div>
          );
        })}
      </Card>

      {/* Phone: one list per day */}
      <div className="space-y-4 md:hidden">
        {days.map((d, i) => {
          const items = jobs.filter((j) => j.startDate! <= d && (j.endDate ?? j.startDate)! >= d);
          if (!items.length && i >= 5) return null;
          return (
            <section key={i}>
              <h2 className={`mb-2 text-sm font-semibold ${i === todayCol ? "text-orange" : ""}`}>
                {weekdayName(d)} {shortDate(d)} {i === todayCol && "· today"}
              </h2>
              {items.length ? (
                <ul className="space-y-2">
                  {items.map((j) => (
                    <li key={j.id}>
                      <Link href={`/app/jobs/${j.id}`} className={`block border-l-[3px] bg-panel px-3 py-2.5 ${BAR[j.stage]}`}>
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold">{j.title}</span>
                          <StagePill stage={j.stage} />
                        </span>
                        <span className="mt-1 flex items-center gap-1 text-xs text-ink-soft">
                          <MapPin className="size-3" /> {j.address}
                        </span>
                        {!crewView && (
                          <span className="mt-1.5 flex -space-x-1">
                            {j.crew.map((c) => {
                              const p = people.find((x) => x.id === c.userId);
                              return p ? <Avatar key={p.id} name={p.name} color={p.color} size={20} /> : null;
                            })}
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="border border-dashed border-line-strong px-3 py-3 text-xs text-ink-faint">Nothing booked</p>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
