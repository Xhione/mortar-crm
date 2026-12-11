import type { Metadata } from "next";
import { requireViewer, STAFF } from "@/auth";
import { Card, PageHeader, QuietLink } from "@/components/ui";
import { db } from "@/lib/db";
import { JobForm } from "./job-form";

export const metadata: Metadata = { title: "New job" };

export default async function NewJobPage({ searchParams }: { searchParams: Promise<{ client?: string }> }) {
  await requireViewer(STAFF);
  const { client } = await searchParams;
  const clients = await db.client.findMany({ select: { id: true, name: true, address: true }, orderBy: { name: "asc" } });
  const selected = clients.find((c) => c.id === client)?.id;
  return (
    <div className="max-w-2xl">
      <QuietLink href="/app/jobs">← Jobs</QuietLink>
      <PageHeader kicker="New lead" title="New job" />
      <Card className="p-6">
        <JobForm clients={clients} selected={selected} />
      </Card>
    </div>
  );
}
