// Rule-based estimate builder. Reads a job description in plain English and turns it into quote lines,
// using only items and prices from the company's price book. Also the fallback when the AI is off.

import type { Kind } from "@/lib/money";

export type PriceBookItem = { id: string; name: string; kind: Kind; unit: string; unitCents: number; keywords: string[]; trade: string };
export type EstimateLine = { priceItemId: string; description: string; kind: Kind; unit: string; qty: number; unitCents: number };
export type Estimate = { lines: EstimateLine[]; assumptions: string[] };

const WORDS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12 };

export type Measures = { area?: number; areaFrom?: string; perimeter?: number; linear?: number; hours?: number };

/** Finds sizes in the text: "8x10", "8 by 10 ft", "120 sq ft", "40 linear feet", "6 hours". */
export function measures(text: string): Measures {
  const t = text.toLowerCase();
  const m: Measures = {};
  const dims = t.match(/(\d+(?:\.\d+)?)\s*(?:'|ft|feet)?\s*(?:x|×|by)\s*(\d+(?:\.\d+)?)\s*(?:'|ft|feet)?/);
  if (dims) {
    const a = Number(dims[1]);
    const b = Number(dims[2]);
    if (a > 0 && b > 0 && a <= 200 && b <= 200) {
      m.area = Math.round(a * b);
      m.perimeter = Math.round(2 * (a + b));
      m.areaFrom = `${a} × ${b} ft`;
    }
  }
  const sq = t.match(/(\d+(?:,\d{3})*(?:\.\d+)?)\s*(?:sq\.?\s*ft|sqft|square\s*feet|sf\b)/);
  if (sq) {
    m.area = Math.round(Number(sq[1].replace(/,/g, "")));
    m.areaFrom = `${m.area} sq ft`;
  }
  const lin = t.match(/(\d+(?:\.\d+)?)\s*(?:linear\s*(?:ft|feet)|lin\.?\s*ft|lf\b|feet of|ft of)/);
  if (lin) m.linear = Math.round(Number(lin[1]));
  const hrs = t.match(/(\d+(?:\.\d+)?)\s*(?:hours|hrs|hr)\b/);
  if (hrs) m.hours = Number(hrs[1]);
  return m;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Every place a keyword appears (whole words, simple plurals). */
function findKeywords(text: string, keywords: string[]): number[] {
  const hits: number[] = [];
  for (const k of keywords) {
    const re = new RegExp(`\\b${escape(k.toLowerCase())}(?:e?s)?\\b`, "g");
    for (const m of text.matchAll(re)) hits.push(m.index);
  }
  return hits.sort((a, b) => a - b);
}

/** "install 3 new outlets" → 3, "two windows" → 2. Stops at punctuation, so "300 sq ft, patch" is not a count. */
function countBefore(text: string, index: number): number | null {
  const words = text.slice(Math.max(0, index - 30), index).trimEnd().split(/\s+/).slice(-3).reverse();
  for (const [i, w] of words.entries()) {
    if (i > 0 && /[,.;:]$/.test(w)) return null;
    const clean = w.replace(/[,.;:]$/, "");
    if (/^\d+$/.test(clean)) return Number(clean);
    if (WORDS[clean] !== undefined) return WORDS[clean];
    if (/[,.;:]$/.test(w)) return null;
  }
  return null;
}

/** Phrases that would match the wrong item ("tile backsplash" is not floor tile). */
const normalise = (t: string) =>
  t
    .replace(/\btile backsplash\b/g, "backsplash")
    .replace(/\bunder(?: the)? cabinets?\b/g, "undercabinet")
    .replace(/\b(back|front|garage|patio|sliding) doors?\b/g, "$1-entry");

/** Labor hours per fixture or device when the text gives no hours. */
const HOURS_PER: Record<string, number> = { Plumbing: 3, Electrical: 0.75 };

const DEFAULT_AREA = 100;

export function buildEstimate(description: string, book: PriceBookItem[]): Estimate {
  const text = normalise(` ${description.toLowerCase().replace(/\s+/g, " ")} `);
  const m = measures(text);
  const assumptions: string[] = [];
  const lines: EstimateLine[] = [];
  let usedDefaultArea = false;

  const hourItems: PriceBookItem[] = [];
  const unitsByTrade = new Map<string, number>();
  for (const item of book) {
    if (item.unit === "job" && item.trade === "General") continue; // added at the end
    const hits = findKeywords(text, item.keywords);
    if (!hits.length) continue;
    if (item.unit === "hour") {
      hourItems.push(item);
      continue;
    }

    let qty: number;
    if (item.unit === "sq ft") {
      qty = m.area ?? DEFAULT_AREA;
      if (!m.area) usedDefaultArea = true;
    } else if (item.unit === "lin ft") {
      qty = m.linear ?? m.perimeter ?? 40;
      if (!m.linear && !m.perimeter) assumptions.push(`${item.name}: no length given, assumed 40 ft.`);
    } else if (item.unit === "day") {
      qty = Math.max(1, Math.ceil((m.area ?? DEFAULT_AREA) / 200));
    } else {
      qty = hits.map((h) => countBefore(text, h)).find((n) => n !== null) ?? 1;
      unitsByTrade.set(item.trade, (unitsByTrade.get(item.trade) ?? 0) + qty);
    }
    lines.push({ priceItemId: item.id, description: item.name, kind: item.kind, unit: item.unit, qty: Math.round(qty * 100), unitCents: item.unitCents });
  }

  // Trade hours: from the text, or from the number of fixtures and devices of that trade.
  for (const item of hourItems) {
    const units = unitsByTrade.get(item.trade) ?? 0;
    const hours = m.hours ?? Math.max(2, Math.ceil(units * (HOURS_PER[item.trade] ?? 1) * 2) / 2);
    if (!m.hours) assumptions.push(`${item.name}: ${hours} h${units ? ` for ${units} fixture${units === 1 ? "" : "s"}` : ""}.`);
    lines.push({ priceItemId: item.id, description: item.name, kind: item.kind, unit: item.unit, qty: Math.round(hours * 100), unitCents: item.unitCents });
  }

  if (lines.length) {
    const demolition = /\b(remove|tear out|tear-out|rip out|demo|demolish|haul away)\b/.test(text);
    for (const item of book.filter((i) => i.trade === "General" && i.unit === "job")) {
      const isDisposal = item.keywords.includes("dumpster");
      if (isDisposal && !demolition) continue;
      lines.push({ priceItemId: item.id, description: item.name, kind: item.kind, unit: item.unit, qty: 100, unitCents: item.unitCents });
    }
  }
  if (m.areaFrom) assumptions.unshift(`Area taken as ${m.area} sq ft (${m.areaFrom}).`);
  else if (usedDefaultArea) assumptions.unshift(`No size given: area assumed ${DEFAULT_AREA} sq ft. Measure on site.`);
  return { lines, assumptions };
}
