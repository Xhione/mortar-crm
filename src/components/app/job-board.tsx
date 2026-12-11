"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { CalendarDays, GripVertical } from "lucide-react";
import { moveJob } from "@/app/app/jobs/actions";
import { Avatar } from "@/components/ui";
import { BOARD, canMove, STAGE_HINT, STAGE_LABEL, type Role, type Stage } from "@/lib/stages";

export type BoardJob = {
  id: string;
  number: number;
  title: string;
  client: string;
  stage: Stage;
  value: string | null;
  dates: string | null;
  crew: { name: string; color: string }[];
  flag: string | null;
};

const DOT: Record<Stage, string> = {
  LEAD: "bg-blue",
  ESTIMATING: "bg-amber",
  SCHEDULED: "bg-[#6b3fd6]",
  IN_PROGRESS: "bg-orange",
  COMPLETED: "bg-green",
  CLOSED: "bg-ink-faint",
  LOST: "bg-red",
};

export function JobBoard({ jobs, role }: { jobs: BoardJob[]; role: Role }) {
  const [list, setOptimistic] = useOptimistic(jobs, (state, { id, stage }: { id: string; stage: Stage }) => state.map((j) => (j.id === id ? { ...j, stage } : j)));
  const [, start] = useTransition();
  const [drag, setDrag] = useState<BoardJob | null>(null);
  const [over, setOver] = useState<Stage | null>(null);
  const [error, setError] = useState("");

  const move = (job: BoardJob, to: Stage) => {
    if (!canMove(role, job.stage, to)) return;
    setError("");
    start(async () => {
      setOptimistic({ id: job.id, stage: to });
      try {
        await moveJob(job.id, to);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not move the job");
      }
    });
  };

  const columns = role === "CREW" ? BOARD.filter((s) => s !== "LEAD" && s !== "ESTIMATING" && s !== "CLOSED") : BOARD;

  return (
    <>
      {error && <p className="mb-3 border border-red/30 bg-[#fdecec] px-3 py-2 text-sm text-red">{error}</p>}
      <div className="-mx-5 snap-x snap-mandatory scroll-px-5 overflow-x-auto px-5 pb-4 lg:-mx-10 lg:snap-none lg:px-10">
        <div className="grid min-w-max auto-cols-[272px] grid-flow-col gap-3">
          {columns.map((stage) => {
            const items = list.filter((j) => j.stage === stage);
            const droppable = drag && canMove(role, drag.stage, stage);
            return (
              <section
                key={stage}
                aria-label={STAGE_LABEL[stage]}
                onDragOver={(e) => {
                  if (!droppable) return;
                  e.preventDefault();
                  setOver(stage);
                }}
                onDragLeave={() => setOver((o) => (o === stage ? null : o))}
                onDrop={(e) => {
                  e.preventDefault();
                  if (drag && droppable) move(drag, stage);
                  setDrag(null);
                  setOver(null);
                }}
                className={`flex min-h-[420px] snap-start flex-col border transition-colors ${over === stage ? "border-ink bg-orange-soft" : droppable ? "border-dashed border-ink-faint bg-paper" : "border-line bg-[#eeebe3]"}`}
              >
                <header className="flex items-center gap-2 px-3 pt-3 pb-2">
                  <span className={`size-2 ${DOT[stage]}`} />
                  <h2 className="text-[13px] font-semibold">{STAGE_LABEL[stage]}</h2>
                  <span className="font-mono text-[11px] text-ink-faint">{items.length}</span>
                </header>
                <p className="px-3 pb-3 text-[11.5px] text-ink-faint">{STAGE_HINT[stage]}</p>
                <ol className="flex flex-1 flex-col gap-2 px-2 pb-2">
                  {items.map((j) => (
                    <li
                      key={j.id}
                      draggable={columns.some((s) => canMove(role, j.stage, s))}
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = "move";
                        setDrag(j);
                      }}
                      onDragEnd={() => {
                        setDrag(null);
                        setOver(null);
                      }}
                      className={`group relative border border-line bg-panel transition ${drag?.id === j.id ? "opacity-40" : "hover:border-ink hover:shadow-[3px_3px_0_var(--color-ink)]"}`}
                    >
                      <Link href={`/app/jobs/${j.id}`} className="block p-3" draggable={false}>
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-mono text-[10.5px] text-ink-faint">J-{j.number}</span>
                          <GripVertical className="size-3.5 text-ink-faint opacity-0 transition group-hover:opacity-100" aria-hidden />
                        </div>
                        <p className="mt-1 text-[14px] leading-snug font-semibold">{j.title}</p>
                        <p className="mt-0.5 text-xs text-ink-soft">{j.client}</p>
                        {j.flag && <p className="mt-2 inline-block bg-[#fdecec] px-1.5 py-0.5 text-[11px] font-semibold text-red">{j.flag}</p>}
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1 font-mono text-[11px] text-ink-soft">
                            {j.dates ? (
                              <>
                                <CalendarDays className="size-3" /> {j.dates}
                              </>
                            ) : (
                              j.value
                            )}
                          </span>
                          <span className="flex -space-x-1.5">
                            {j.crew.map((c) => (
                              <Avatar key={c.name} name={c.name} color={c.color} size={20} />
                            ))}
                          </span>
                        </div>
                        {j.dates && j.value && <p className="mt-1 font-mono text-[11px] font-semibold">{j.value}</p>}
                      </Link>
                      {/* Touch screens and keyboards: move without drag and drop (on desktop it shows when focused) */}
                      <MoveSelect job={j} role={role} columns={columns} onMove={move} />
                    </li>
                  ))}
                  {!items.length && <li className="grid flex-1 place-items-center px-3 py-8 text-center text-xs text-ink-faint">{droppable ? "Drop here" : "Nothing here"}</li>}
                </ol>
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}

function MoveSelect({ job, role, columns, onMove }: { job: BoardJob; role: Role; columns: Stage[]; onMove: (j: BoardJob, s: Stage) => void }) {
  const targets = [...columns, "LOST" as Stage].filter((s) => canMove(role, job.stage, s));
  if (!targets.length) return null;
  return (
    <label className="flex items-center gap-2 border-t border-line px-3 py-1.5 text-[11.5px] text-ink-faint pointer-fine:sr-only pointer-fine:focus-within:not-sr-only">
      Move to
      <select
        value=""
        onChange={(e) => e.target.value && onMove(job, e.target.value as Stage)}
        className="flex-1 bg-transparent py-0.5 text-[11.5px] font-medium text-ink outline-none"
        aria-label={`Move ${job.title} to another stage`}
      >
        <option value="">choose…</option>
        {targets.map((s) => (
          <option key={s} value={s}>
            {STAGE_LABEL[s]}
          </option>
        ))}
      </select>
    </label>
  );
}
