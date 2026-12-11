import { LogOut } from "lucide-react";
import Link from "next/link";
import { requireViewer } from "@/auth";
import { Avatar, Logo } from "@/components/ui";
import { Nav } from "@/components/app/nav";
import { logout } from "@/app/login/actions";
import { db } from "@/lib/db";
import { day } from "@/lib/demo-data";

const ROLE_LABEL = { OWNER: "Owner", OFFICE: "Office", CREW: "Crew" } as const;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireViewer();
  const crew = viewer.role === "CREW";
  const [newLeads, overdue] = crew
    ? [0, 0]
    : await Promise.all([db.job.count({ where: { stage: "LEAD" } }), db.invoice.count({ where: { status: "SENT", dueDate: { lt: day(0) } } })]);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[236px_minmax(0,1fr)]">
      <aside className="z-30 flex flex-col gap-3 bg-ink p-3 text-white lg:sticky lg:top-0 lg:h-dvh lg:gap-8 lg:p-4">
        <div className="flex items-center justify-between lg:block">
          <Link href={crew ? "/app/schedule" : "/app"} className="flex items-center gap-2.5 px-2 py-1 text-[17px] font-bold tracking-tight">
            <Logo className="size-6 text-white" /> Mortar
          </Link>
          <p className="mt-1 hidden px-2 font-mono text-[10.5px] text-white/40 lg:block">Harbor &amp; Pine Renovations</p>
        </div>
        <Nav role={viewer.role} badges={{ "/app/jobs": newLeads, "/app/invoices": overdue }} />
        <div className="mt-auto hidden border-t border-white/10 pt-4 lg:block">
          <div className="flex items-center gap-3 px-2">
            <Avatar name={viewer.name} color={viewer.color} size={32} />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{viewer.name}</p>
              <p className="font-mono text-[10.5px] tracking-wider text-white/45 uppercase">{ROLE_LABEL[viewer.role]}</p>
            </div>
          </div>
          <form action={logout} className="mt-3">
            <button className="flex w-full items-center gap-2 px-2 py-1.5 text-[13px] text-white/50 hover:text-white">
              <LogOut className="size-4" /> {viewer.demo ? "Switch role" : "Sign out"}
            </button>
          </form>
        </div>
      </aside>
      <div className="min-w-0">
        {viewer.demo && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-orange-soft px-5 py-2 text-[13px] lg:px-10">
            <span>
              <b>Demo</b> · signed in as {viewer.name} ({ROLE_LABEL[viewer.role].toLowerCase()}). Fictional company, restored every night.
            </span>
            <form action={logout} className="lg:hidden">
              <button className="font-medium underline underline-offset-4">Switch role</button>
            </form>
          </div>
        )}
        <main className="mx-auto max-w-[1280px] px-5 py-8 lg:px-10 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
