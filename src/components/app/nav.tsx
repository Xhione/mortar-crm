"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, CalendarDays, FileText, Hammer, LayoutDashboard, Receipt, Users } from "lucide-react";
import type { Role } from "@/lib/stages";

const ITEMS = [
  { href: "/app", label: "Dashboard", Icon: LayoutDashboard, roles: ["OWNER", "OFFICE"] },
  { href: "/app/jobs", label: "Jobs", crewLabel: "My jobs", Icon: Hammer, roles: ["OWNER", "OFFICE", "CREW"] },
  { href: "/app/schedule", label: "Schedule", crewLabel: "My week", Icon: CalendarDays, roles: ["OWNER", "OFFICE", "CREW"] },
  { href: "/app/clients", label: "Clients", Icon: Users, roles: ["OWNER", "OFFICE"] },
  { href: "/app/quotes", label: "Quotes", Icon: FileText, roles: ["OWNER", "OFFICE"] },
  { href: "/app/invoices", label: "Invoices", Icon: Receipt, roles: ["OWNER", "OFFICE"] },
  { href: "/app/price-book", label: "Price book", Icon: BookOpen, roles: ["OWNER", "OFFICE"] },
] as const;

export function Nav({ role, badges }: { role: Role; badges: Partial<Record<string, number>> }) {
  const path = usePathname();
  const items = ITEMS.filter((i) => (i.roles as readonly string[]).includes(role));
  return (
    <nav aria-label="Main" className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
      {items.map((i) => {
        const active = i.href === "/app" ? path === "/app" : path.startsWith(i.href);
        const label = role === "CREW" && "crewLabel" in i ? i.crewLabel : i.label;
        const badge = badges[i.href];
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={active ? "page" : undefined}
            className={`relative flex shrink-0 items-center gap-3 px-3 py-2 text-[14px] transition ${active ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white"}`}
          >
            {active && <span aria-hidden className="absolute top-1.5 bottom-1.5 left-0 hidden w-[3px] bg-orange lg:block" />}
            <i.Icon className="size-[17px]" />
            {label}
            {!!badge && <span className="ml-auto bg-orange px-1.5 font-mono text-[10.5px] font-bold text-white">{badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
