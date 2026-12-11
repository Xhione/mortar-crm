import { db } from "@/lib/db";
import { invoicePdf } from "@/lib/pdf";
import { canOpen, pdfResponse } from "@/lib/pdf-access";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const inv = await db.invoice.findUnique({ where: { id }, include: { client: true, job: true } });
  if (!inv || !(await canOpen(req, inv.client.portalToken))) return new Response("Not found", { status: 404 });
  if ((inv.status === "DRAFT" || inv.status === "VOID") && new URL(req.url).searchParams.get("t")) return new Response("Not found", { status: 404 });
  return pdfResponse(await invoicePdf(inv), `INV-${inv.number}.pdf`);
}
