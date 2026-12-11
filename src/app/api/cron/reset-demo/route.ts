import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { writeDemo } from "@/lib/demo-data";

// Vercel Cron calls this every night (see vercel.json) with "Authorization: Bearer $CRON_SECRET".
// Visitors can change anything in the public demo, so the demo company is written again daily,
// with dates moved to the new "today".
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (process.env.DEMO_MODE !== "true") return NextResponse.json({ skipped: "DEMO_MODE is off" });
  await writeDemo(db);
  return NextResponse.json({ ok: true, resetAt: new Date().toISOString() });
}
