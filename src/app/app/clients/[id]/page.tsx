import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Mail, Phone } from "lucide-react";
import { requireViewer, STAFF } from "@/auth";
import { ButtonLink, Card, CardHead, Label, QuietLink, StagePill, StatusPill } from "@/components/ui";
import { CopyLink } from "@/components/app/copy-link";
import { db } from "@/lib/db";
import { day } from "@/lib/demo-data";
import { shortDate, timeAgo } from "@/lib/dates";
import { docNumber, money } from "@/lib/money";
import { invoiceState, mainQuote, totalOf } from "@/lib/queries";
import { ClientForm } from "./client-form";

export const metadata: Metadata = { title: "Client" };

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  await requireViewer(STAFF);
  const { id } = await params;
  const client = await db.client.findUnique({
    where: { id },
    include: {
      jobs: { include: { quotes: { include: { items: true } } }, orderBy: { createdAt: "desc" } },
      invoices: { orderBy: { createdAt: "desc" } },
      activity: { orderBy: { createdAt: "desc" }, take: 12, include: { user: { select: { name: true } } } },
    },
  });
  if (!client) notFound();
  const today = day(0);
  const paid = client.invoices.filter((i) => i.status === "PAID").reduce((s, i) => s + i.amountCents, 0);
  const owes = client.invoices.filter((i) => i.status === "SENT").reduce((s, i) => s + i.amountCents, 0);

  return (
    <>
      <QuietLink href="/app/clients">← Clients</QuietLink>
      <div className="mt-3 mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Label>Client since {shortDate(client.createdAt)}</Label>
          <h1 className="mt-1 text-[28px] leading-tight font-semibold tracking-[-0.02em]">{client.name}</h1>
          <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-ink-soft">
            {client.phone && (
              <a href={`tel:${client.phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-1 hover:text-ink">
                <Phone className="size-3.5" /> {client.phone}
              </a>
            )}
            {client.email && (
              <a href={`mailto:${client.email}`} className="flex items-center gap-1 hover:text-ink">
                <Mail className="size-3.5" /> {client.email}
              </a>
            )}
          </p>
        </div>
        <ButtonLink href={`/app/jobs/new?client=${client.id}`}>+ New job for {client.name.split(" ")[0]}</ButtonLink>
      </div>

      <div className="mb-6 grid gap-px border border-line bg-line sm:grid-cols-3">
        {[
          ["Jobs", String(client.jobs.length)],
          ["Paid so far", money(paid)],
          ["Owes now", owes ? money(owes) : "—"],
        ].map(([l, v]) => (
          <div key={l} className="bg-panel px-5 py-4">
            <Label>{l}</Label>
            <p className="tabular mt-1 text-2xl font-semibold tracking-[-0.02em]">{v}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHead title="Jobs" />
            <ul className="divide-y divide-line">
              {client.jobs.map((j) => {
                const q = mainQuote(j.quotes);
                return (
                  <li key={j.id}>
                    {/* Phone: number and title on one line, stage and value below. Wider screens: one row. */}
                    <Link href={`/app/jobs/${j.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 px-5 py-3 hover:bg-paper sm:flex">
                      <span className="col-span-2 flex min-w-0 items-baseline gap-3 sm:flex-1">
                        <span className="w-16 shrink-0 font-mono text-xs text-ink-soft">{docNumber("J", j.number)}</span>
                        <span className="min-w-0 text-sm font-medium">{j.title}</span>
                      </span>
                      <span className="justify-self-start">
                        <StagePill stage={j.stage} />
                      </span>
                      <span className="tabular text-right text-sm sm:w-24">{q ? money(totalOf(q), true) : "—"}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
          <Card>
            <CardHead title="Invoices" />
            <ul className="divide-y divide-line">
              {client.invoices.map((inv) => (
                <li key={inv.id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 px-5 py-3 text-sm sm:flex">
                  <span className="col-span-2 flex min-w-0 items-baseline gap-3 sm:flex-1">
                    <span className="w-20 shrink-0 font-mono text-xs text-ink-soft">{docNumber("INV", inv.number)}</span>
                    <span className="min-w-0 sm:truncate">{inv.description}</span>
                  </span>
                  <span className="justify-self-start">
                    <StatusPill status={invoiceState(inv, today)} />
                  </span>
                  <span className="tabular text-right font-semibold sm:w-24">{money(inv.amountCents)}</span>
                </li>
              ))}
              {!client.invoices.length && <li className="px-5 py-6 text-center text-sm text-ink-soft">No invoices yet.</li>}
            </ul>
          </Card>
        </div>
        <div className="space-y-6">
          <Card className="p-5">
            <Label>Client portal</Label>
            <p className="mt-2 text-sm text-ink-soft">A private link where {client.name.split(" ")[0]} reads and signs quotes, pays invoices and sees job progress. Send it once, it keeps working.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <CopyLink path={`/portal/${client.portalToken}`} />
              <Link href={`/portal/${client.portalToken}`} target="_blank" className="btn h-8 bg-ink px-3 text-[13px] text-white">
                Open <ExternalLink className="size-3.5" />
              </Link>
            </div>
          </Card>
          <Card>
            <CardHead title="Contact details" />
            <ClientForm id={client.id} client={client} />
          </Card>
          <Card>
            <CardHead title="History" />
            <ol className="space-y-3 px-5 py-4 text-sm">
              {client.activity.map((a) => (
                <li key={a.id}>
                  <p>{a.text}</p>
                  <p className="font-mono text-[10.5px] text-ink-faint">
                    {a.user?.name ?? "Client"} · {timeAgo(a.createdAt)}
                  </p>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}
