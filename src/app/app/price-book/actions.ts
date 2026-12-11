"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertViewer } from "@/auth";
import { db } from "@/lib/db";
import { parseCents } from "@/lib/money";

export type PriceState = { error?: string; ok?: boolean };

const schema = z.object({
  name: z.string().trim().min(2, "Name the item").max(100),
  trade: z.string().trim().min(2, "Pick a trade").max(40),
  kind: z.enum(["LABOR", "MATERIAL", "OTHER"]),
  unit: z.string().trim().min(1).max(16),
  price: z.string(),
  keywords: z.string().max(300),
});

function parse(form: FormData) {
  const parsed = schema.safeParse(Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)])));
  if (!parsed.success) return { error: parsed.error.issues[0].message } as const;
  const unitCents = parseCents(parsed.data.price);
  if (unitCents === null) return { error: "Check the price" } as const;
  const keywords = [...new Set(parsed.data.keywords.split(",").map((k) => k.trim().toLowerCase()).filter((k) => k.length > 1))].slice(0, 12);
  const { price: _price, ...rest } = parsed.data;
  void _price;
  return { data: { ...rest, unitCents, keywords } } as const;
}

export async function savePriceItem(id: string | null, _prev: PriceState, form: FormData): Promise<PriceState> {
  await assertViewer(["OWNER"]);
  const p = parse(form);
  if ("error" in p) return { error: p.error };
  if (id) await db.priceItem.update({ where: { id }, data: p.data });
  else await db.priceItem.create({ data: p.data });
  revalidatePath("/app/price-book");
  return { ok: true };
}

export async function deletePriceItem(id: string) {
  await assertViewer(["OWNER"]);
  await db.priceItem.delete({ where: { id } });
  revalidatePath("/app/price-book");
}
