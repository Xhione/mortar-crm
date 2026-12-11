import "server-only";
import { getViewer } from "@/auth";

/** Office and owner may open every document; a client only their own, with the portal token in ?t=. */
export async function canOpen(req: Request, clientToken: string) {
  const viewer = await getViewer();
  if (viewer && viewer.role !== "CREW") return true;
  const t = new URL(req.url).searchParams.get("t");
  return Boolean(t && t === clientToken);
}

export function pdfResponse(bytes: Uint8Array, filename: string) {
  return new Response(Buffer.from(bytes), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${filename}"`, "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
  });
}
