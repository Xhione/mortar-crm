import { describe, expect, it } from "vitest";
import { depositCents, docNumber, lineCents, money, parseCents, parseQty, qtyText, quoteTotals } from "@/lib/money";

describe("money", () => {
  it("formats US dollars", () => {
    expect(money(123456)).toBe("$1,234.56");
    expect(money(123456, true)).toBe("$1,235");
    expect(money(0)).toBe("$0.00");
  });

  it("parses prices typed by people", () => {
    expect(parseCents("1,250.00")).toBe(125000);
    expect(parseCents("$ 49.9")).toBe(4990);
    expect(parseCents("12,50")).toBe(1250);
    expect(parseCents("abc")).toBeNull();
    expect(parseCents("-5")).toBeNull();
  });

  it("keeps quantities in hundredths", () => {
    expect(parseQty("4.5")).toBe(450);
    expect(qtyText(450)).toBe("4.5");
    expect(qtyText(100)).toBe("1");
    expect(lineCents({ qty: 250, unitCents: 1999 })).toBe(4998); // 2.5 × $19.99 = $49.975
  });

  it("taxes materials only", () => {
    const t = quoteTotals(
      [
        { kind: "LABOR", qty: 1000, unitCents: 10000 }, // $1,000
        { kind: "MATERIAL", qty: 100, unitCents: 50000 }, // $500
        { kind: "OTHER", qty: 100, unitCents: 25000 }, // $250
      ],
      825,
    );
    expect(t).toEqual({ labor: 100000, materials: 50000, other: 25000, subtotal: 175000, tax: 4125, total: 179125 });
  });

  it("rounds the deposit to whole dollars and never above the total", () => {
    expect(depositCents(526871, 30)).toBe(158100);
    expect(depositCents(5000, 100)).toBe(5000);
    expect(depositCents(100000, 0)).toBe(0);
  });

  it("numbers documents", () => {
    expect(docNumber("INV", 3001)).toBe("INV-3001");
  });
});
