import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { invoicePdf, quotePdf } from "@/lib/pdf";

const client = { name: "Grace Chen", company: "", email: "grace@example.com", phone: "(503) 555-0142", address: "2218 NE Alder St" };
const job = { number: 1041, title: "Hall bathroom remodel", address: "2218 NE Alder St", description: "Retile an 8×10 bathroom — “new” vanity", client };

describe("pdf", () => {
  it("draws a quote, including characters Helvetica lacks and long lists", async () => {
    const items = Array.from({ length: 60 }, (_, i) => ({ kind: (["LABOR", "MATERIAL", "OTHER"] as const)[i % 3], description: `Line ${i} ✓ with a fairly long description that has to wrap onto a second line in the table`, unit: "each", qty: 100, unitCents: 1000 }));
    const bytes = await quotePdf({ number: 2041, status: "ACCEPTED", createdAt: new Date(), validUntil: null, taxBp: 825, depositPct: 30, notes: "Line one\nLine two", signedName: "Grace Chen", decidedAt: new Date(), items, job });
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBeGreaterThan(1);
    expect(doc.getTitle()).toBe("Quote Q-2041");
  });
  it("draws an invoice and a receipt", async () => {
    const base = { number: 3001, kind: "DEPOSIT", description: "Deposit (30%)", amountCents: 158100, dueDate: new Date(), sentAt: new Date(), createdAt: new Date(), client, job };
    expect((await PDFDocument.load(await invoicePdf({ ...base, status: "SENT", paidAt: null }))).getPageCount()).toBe(1);
    expect((await PDFDocument.load(await invoicePdf({ ...base, status: "PAID", paidAt: new Date() }))).getTitle()).toBe("Invoice INV-3001");
  });
});
