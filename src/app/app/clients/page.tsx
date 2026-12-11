import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { requireViewer, STAFF } from "@/auth";
import { ButtonLink, Card, Empty, Label, PageHeader, StagePill, inputClass } from "@/components/ui";
import { db } from "@/lib/db";
import { day } from "@/lib/demo-data";
import { money } from "@/lib/money";

export const metadata: Metadata = { title: "Clients" };

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireViewer(STAFF);
  const q = ((await searchParams).q ?? "").trim().slice(0, 60);
  const today = day(0);
  const clients = await db.client.findMany({
    where: q ? { OR: ["name", "company", "email", "phone", "address"].map((f) => ({ [f]: { contains: q, mode: "insensitive" as const } })) } : {},
    include: { jobs: { select: { stage: true, updatedAt: true }, orderBy: { updatedAt: "desc" } }, invoices: { select: { status: true, amountCents: true, dueDate: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <>
      <PageHeader kicker={`${clients.length} ${q ? "found" : "people and companies"}`} title="Clients">
        <ButtonLink href="/app/jobs/new">+ New job</ButtonLink>
      </PageHeader>
      <form className="relative mb-5 max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-faint" />
        <input name="q" defaultValue={q} placeholder="Search name, street, phone…" className={`${inputClass} pl-9`} aria-label="Search clients" />
      </form>
      {clients.length ? (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-line text-left">
                {["Client", "Contact", "Latest job", "Lifetime", "Owes"].map((h, i) => (
                  <th key={h} className={`px-5 py-2.5 ${i >= 3 ? "text-right" : ""}`}>
                    <Label>{h}</Label>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {clients.map((c) => {
                const paid = c.invoices.filter((i) => i.status === "PAID").reduce((s, i) => s + i.amountCents, 0);
                const open = c.invoices.filter((i) => i.status === "SENT");
                const owes = open.reduce((s, i) => s + i.amountCents, 0);
                const late = open.some((i) => i.dueDate < today);
                return (
                  <tr key={c.id} className="hover:bg-paper">
                    <td className="px-5 py-3">
                      <Link href={`/app/clients/${c.id}`} className="font-medium hover:underline">
                        {c.name}
                      </Link>
                      <span className="block text-xs text-ink-soft">{c.company || c.address.split(",")[0]}</span>
                    </td>
                    <td className="px-5 py-3 text-xs text-ink-soft">
                      {c.phone}
                      <span className="block">{c.email}</span>
                    </td>
                    <td className="px-5 py-3">{c.jobs[0] ? <StagePill stage={c.jobs[0].stage} /> : <span className="text-xs text-ink-faint">no jobs</span>}</td>
                    <td className="tabular px-5 py-3 text-right">{money(paid, true)}</td>
                    <td className={`tabular px-5 py-3 text-right font-semibold ${late ? "text-red" : ""}`}>{owes ? money(owes, true) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      ) : (
        <Empty title="No clients match" text={`Nothing found for “${q}”.`} />
      )}
    </>
  );
}
