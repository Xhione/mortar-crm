import { describe, expect, it } from "vitest";
import { buildEstimate, measures, type PriceBookItem } from "@/lib/estimate";
import { cleanAnswer } from "@/lib/ai/estimate";
import { CLIENTS, HISTORY, JOBS, PRICE_BOOK } from "@/lib/sample-data";

const book: PriceBookItem[] = PRICE_BOOK.map((p, i) => ({ id: `p${i}`, name: p.name, kind: p.kind, unit: p.unit, unitCents: Math.round(p.price * 100), keywords: p.keywords, trade: p.trade }));
const line = (e: ReturnType<typeof buildEstimate>, name: string) => e.lines.find((l) => l.description === name);

describe("measures", () => {
  it("reads room sizes, areas, lengths and hours", () => {
    expect(measures("an 8x10 bathroom")).toMatchObject({ area: 80, perimeter: 36 });
    expect(measures("about 1,200 sq ft")).toMatchObject({ area: 1200 });
    expect(measures("baseboard, 110 linear ft")).toMatchObject({ linear: 110 });
    expect(measures("allow 6 hours")).toMatchObject({ hours: 6 });
  });
});

describe("rule-based estimate", () => {
  it("prices a bathroom from the book with quantities from the text", () => {
    const e = buildEstimate("Tear out the tub surround in an 8x10 bathroom. Retile floor and shower, new vanity and toilet. Permit needed.", book);
    expect(line(e, "Tile installation")?.qty).toBe(8000);
    expect(line(e, "Vanity with quartz top, 36 in")?.qty).toBe(100);
    expect(line(e, "Dumpster and disposal")).toBeDefined(); // something is torn out
    expect(line(e, "Permit and inspection fees")).toBeDefined();
    expect(line(e, "Licensed plumber")?.qty).toBeGreaterThanOrEqual(600); // hours from the fixtures
    for (const l of e.lines) expect(book.some((b) => b.id === l.priceItemId && b.unitCents === l.unitCents)).toBe(true);
  });

  it("counts items and does not mistake an area for a count", () => {
    const e = buildEstimate("Paint 2 bedrooms, 300 sq ft, patch 4 drywall holes, replace 2 interior doors.", book);
    expect(line(e, "Drywall patch and repair")?.qty).toBe(400);
    expect(line(e, "Interior door, prehung, installed")?.qty).toBe(200);
  });

  it("does not read a tile backsplash as a tiled floor", () => {
    const e = buildEstimate("Tile backsplash for the kitchen and 6 recessed lights.", book);
    expect(line(e, "Tile backsplash, standard kitchen")).toBeDefined();
    expect(line(e, "Tile installation")).toBeUndefined();
    expect(line(e, "LED recessed light, 6 in")?.qty).toBe(600);
  });

  it("says what it assumed when no size is given", () => {
    const e = buildEstimate("Retile the laundry room floor.", book);
    expect(line(e, "Tile installation")?.qty).toBe(10000);
    expect(e.assumptions.join(" ")).toMatch(/assumed/i);
  });

  it("returns nothing for work the book does not cover", () => {
    expect(buildEstimate("Fix the roof shingles", book).lines).toEqual([]);
  });

  it("gives every sample job a sane price", () => {
    for (const j of [...JOBS, ...HISTORY]) {
      const e = buildEstimate(j.description, book);
      const total = e.lines.reduce((s, l) => s + (l.qty * l.unitCents) / 100, 0);
      expect(total, j.title).toBeGreaterThan(50_000);
      expect(total, j.title).toBeLessThan(3_000_000);
    }
  });
});

describe("AI answer cleaning", () => {
  it("keeps only real book items, takes prices from the book and drops nonsense", () => {
    const clean = cleanAnswer(
      {
        items: [
          { id: "p1", qty: 80 },
          { id: "p1", qty: 5 }, // duplicate
          { id: "made-up", qty: 3 }, // not in the book
          { id: "p2", qty: -4 }, // negative
          { id: "p3", qty: Number.NaN },
        ],
        assumptions: ["Floor is 80 sq ft.", "", 42 as unknown as string],
        questions: [],
      },
      book,
    );
    expect(clean?.lines).toHaveLength(1);
    expect(clean?.lines[0]).toMatchObject({ priceItemId: "p1", qty: 8000, unitCents: book[1].unitCents });
    expect(clean?.assumptions).toEqual(["Floor is 80 sq ft."]);
  });

  it("returns null when nothing usable is left", () => {
    expect(cleanAnswer({ items: [{ id: "x", qty: 1 }], assumptions: [], questions: [] }, book)).toBeNull();
  });
});

describe("sample data", () => {
  it("only refers to clients that exist", () => {
    const keys = new Set(CLIENTS.map((c) => c.key));
    for (const j of [...JOBS, ...HISTORY]) expect(keys.has(j.client), j.title).toBe(true);
  });
  it("uses unique job numbers", () => {
    const nums = JOBS.map((j) => j.n);
    expect(new Set(nums).size).toBe(nums.length);
  });
});
