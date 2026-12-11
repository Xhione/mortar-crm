// Money is always integer cents, quantities are integer hundredths. No floating point totals.

export type Kind = "LABOR" | "MATERIAL" | "OTHER";
export type Line = { kind: Kind; qty: number; unitCents: number };

export const KIND_LABEL: Record<Kind, string> = { LABOR: "Labor", MATERIAL: "Materials", OTHER: "Other" };

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const usdRound = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/** "$1,234.50", or "$1,235" with round = true. */
export const money = (cents: number, round = false) => (round ? usdRound : usd).format(cents / 100);

/** 250 → "2.5", 100 → "1" */
export const qtyText = (hundredths: number) => String(Number((hundredths / 100).toFixed(2)));

/** "2.5" or "2,5" → 250. Null when it is not a positive number. */
export function parseQty(text: string): number | null {
  const n = Number(text.trim().replace(",", "."));
  if (!Number.isFinite(n) || n <= 0 || n > 100000) return null;
  return Math.round(n * 100);
}

/** "$1,250.5" / "1250,50" → 125050 cents. Null when it is not a valid amount. */
export function parseCents(text: string): number | null {
  const clean = text.trim().replace(/[$\s]/g, "");
  const n = Number(/,\d{1,2}$/.test(clean) && !clean.includes(".") ? clean.replace(",", ".") : clean.replace(/,/g, ""));
  if (!Number.isFinite(n) || n < 0 || n > 10_000_000) return null;
  return Math.round(n * 100);
}

export const lineCents = (l: Pick<Line, "qty" | "unitCents">) => Math.round((l.qty * l.unitCents) / 100);

export type Totals = { labor: number; materials: number; other: number; subtotal: number; tax: number; total: number };

/** Sales tax applies to materials only (labor is not taxed in most US states). */
export function quoteTotals(lines: Line[], taxBp: number): Totals {
  const sum = (k: Kind) => lines.filter((l) => l.kind === k).reduce((s, l) => s + lineCents(l), 0);
  const labor = sum("LABOR");
  const materials = sum("MATERIAL");
  const other = sum("OTHER");
  const subtotal = labor + materials + other;
  const tax = Math.round((materials * taxBp) / 10000);
  return { labor, materials, other, subtotal, tax, total: subtotal + tax };
}

/** Deposit rounded to whole dollars, never more than the total. */
export const depositCents = (total: number, pct: number) => Math.min(total, Math.round((total * pct) / 100 / 100) * 100);

export const docNumber = (prefix: "J" | "Q" | "INV", n: number) => `${prefix}-${n}`;
