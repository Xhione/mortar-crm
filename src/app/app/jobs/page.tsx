import type { Metadata } from "next";
import { requireViewer } from "@/auth";
import { ButtonLink, PageHeader } from "@/components/ui";
import { JobBoard, type BoardJob } from "@/components/app/job-board";
import { db } from "@/lib/db";
import { day } from "@/lib/demo-data";
import { shortDate } from "@/lib/dates";
import { money } from "@/lib/money";
import { jobScope, mainQuote, totalOf } from "@/lib/queries";

export const metadata: Metadata = { title: "Jobs" };

export default async function JobsPage() {
  const viewer = await requireViewer();
  const crew = viewer.role === "CREW";
  const today = day(0);
  const jobs = await db.job.findMany({
    where: { ...jobScope(viewer), stage: { not: "LOST" }, OR: [{ stage: { not: "CLOSED" } }, { endDate: { gte: day(-45) } }, { endDate: null, updatedAt: { gte: day(-45) } }] },
    include: {
      client: { select: { name: true } },
      crew: { include: { user: { select: { name: true, color: true } } } },
      quotes: { include: { items: true } },
      invoices: { select: { status: true, dueDate: true } },
    },
    orderBy: [{ startDate: "asc" }, { createdAt: "desc" }],
  });

  const board: BoardJob[] = jobs.map((j) => {
    const q = mainQuote(j.quotes);
    const overdue = j.invoices.some((i) => i.status === "SENT" && i.dueDate < today);
    const waiting = q?.status === "SENT";
    return {
      id: j.id,
      number: j.number,
      title: j.title,
      client: j.client.name,
      stage: j.stage,
      value: !crew && q ? money(totalOf(q), true) : null,
      dates: j.startDate ? `${shortDate(j.startDate)} – ${shortDate(j.endDate ?? j.startDate)}` : null,
      crew: j.crew.map((c) => c.user),
      flag: crew ? null : overdue ? "Invoice overdue" : waiting ? "Waiting for signature" : j.stage === "LEAD" ? "Needs a quote" : null,
    };
  });

  return (
    <>
      <PageHeader kicker={crew ? "Jobs you are on" : "Pipeline"} title={crew ? "My jobs" : "Jobs"}>
        {!crew && <ButtonLink href="/app/jobs/new">+ New job</ButtonLink>}
      </PageHeader>
      <p className="-mt-4 mb-5 text-sm text-ink-soft">
        {crew ? "Drag a job to In progress when you start, and to Completed when you finish." : "Drag cards between columns, or use “Move to” on a phone. Closed jobs stay here for 45 days."}
      </p>
      <JobBoard jobs={board} role={viewer.role} />
    </>
  );
}
