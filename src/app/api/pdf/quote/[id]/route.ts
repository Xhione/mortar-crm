import { db } from "@/lib/db";
import { quotePdf } from "@/lib/pdf";
import { canOpen, pdfResponse } from "@/lib/pdf-access";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const quote = await db.quote.findUnique({ where: { id }, include: { items: { orderBy: { position: "asc" } }, job: { include: { client: true } } } });
  if (!quote || !(await canOpen(req, quote.job.client.portalToken))) return new Response("Not found", { status: 404 });
  // Clients never see drafts
  if (quote.status === "DRAFT" && new URL(req.url).searchParams.get("t")) return new Response("Not found", { status: 404 });
  return pdfResponse(await quotePdf(quote), `Q-${quote.number}.pdf`);
}
