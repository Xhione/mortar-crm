import "server-only";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { KIND_LABEL, depositCents, lineCents, money, qtyText, quoteTotals, type Kind } from "@/lib/money";
import { longDate } from "@/lib/dates";

// US Letter quotes and invoices, drawn with pdf-lib's built-in Helvetica.

const W = 612;
const H = 792;
const M = 54;
const INK = rgb(0.08, 0.09, 0.11);
const SOFT = rgb(0.36, 0.38, 0.44);
const LINE = rgb(0.87, 0.85, 0.8);
const ORANGE = rgb(1, 0.357, 0.078);
const PAPER = rgb(0.957, 0.949, 0.925);

/** Helvetica (WinAnsi) cannot draw every character; replace the rest. */
const safe = (s: string) =>
  s
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[−]/g, "-")
    .replace(/[^\n\x20-\x7e -ÿ–—•…]/g, "");

type Ctx = { doc: PDFDocument; page: PDFPage; y: number; font: PDFFont; bold: PDFFont };

function text(c: Ctx, s: string, x: number, size = 10, opts: { bold?: boolean; color?: ReturnType<typeof rgb>; right?: boolean } = {}) {
  const f = opts.bold ? c.bold : c.font;
  const str = safe(s).replace(/\n/g, " ");
  const dx = opts.right ? f.widthOfTextAtSize(str, size) : 0;
  c.page.drawText(str, { x: x - dx, y: c.y, size, font: f, color: opts.color ?? INK });
}

function wrap(font: PDFFont, s: string, size: number, width: number) {
  const lines: string[] = [];
  for (const para of safe(s).split("\n")) {
    let line = "";
    for (const word of para.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) > width && line) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
  }
  return lines;
}

function ensure(c: Ctx, space: number) {
  if (c.y - space > M + 30) return;
  c.page = c.doc.addPage([W, H]);
  c.y = H - M;
}

async function start(title: string) {
  const doc = await PDFDocument.create();
  doc.setTitle(title);
  doc.setProducer("Mortar CRM");
  const c: Ctx = { doc, page: doc.addPage([W, H]), y: H - M, font: await doc.embedFont(StandardFonts.Helvetica), bold: await doc.embedFont(StandardFonts.HelveticaBold) };
  // Brick logo
  const bricks = [
    [0, 0, 14, 6, INK],
    [16, 0, 8, 6, ORANGE],
    [0, 8, 6, 6, INK],
    [8, 8, 16, 6, INK],
    [0, 16, 14, 6, INK],
    [16, 16, 8, 6, INK],
  ] as const;
  for (const [x, y, w, h, color] of bricks) c.page.drawRectangle({ x: M + x, y: H - M - 14 - y + 6, width: w, height: h, color });
  c.y = H - M - 4;
  text(c, "Harbor & Pine Renovations", M + 34, 13, { bold: true });
  c.y -= 14;
  text(c, "2400 SE Division St, Portland, OR 97202  ·  (503) 555-0100  ·  CCB #000000 (demo)", M + 34, 8.5, { color: SOFT });
  return c;
}

function footer(c: Ctx) {
  const pages = c.doc.getPages();
  pages.forEach((p, i) => {
    p.drawLine({ start: { x: M, y: M - 10 }, end: { x: W - M, y: M - 10 }, thickness: 0.5, color: LINE });
    p.drawText(safe(`Demo document of a fictional company, made with Mortar CRM  ·  page ${i + 1} of ${pages.length}`), { x: M, y: M - 24, size: 7.5, font: c.font, color: SOFT });
  });
}

function heading(c: Ctx, label: string, number: string, lines: string[]) {
  c.y = H - M - 4;
  text(c, label.toUpperCase(), W - M, 9, { bold: true, color: ORANGE, right: true });
  c.y -= 18;
  text(c, number, W - M, 18, { bold: true, right: true });
  for (const l of lines) {
    c.y -= 13;
    text(c, l, W - M, 8.5, { color: SOFT, right: true });
  }
  c.y = Math.min(c.y, H - M - 60) - 26;
  c.page.drawLine({ start: { x: M, y: c.y + 12 }, end: { x: W - M, y: c.y + 12 }, thickness: 1.2, color: INK });
}

function twoBlocks(c: Ctx, left: [string, string[]], right: [string, string[]]) {
  const top = c.y - 8;
  const col = (x: number, [label, lines]: [string, string[]], width: number) => {
    c.y = top;
    text(c, label.toUpperCase(), x, 7.5, { bold: true, color: SOFT });
    lines.forEach((l, i) => {
      for (const w of wrap(i === 0 ? c.bold : c.font, l, 9.5, width)) {
        c.y -= 13;
        text(c, w, x, 9.5, { bold: i === 0 });
      }
    });
    return c.y;
  };
  const a = col(M, left, 230);
  const b = col(M + 270, right, W - M - (M + 270));
  c.y = Math.min(a, b) - 24;
}

export type PdfQuote = {
  number: number;
  status: string;
  createdAt: Date;
  validUntil: Date | null;
  taxBp: number;
  depositPct: number;
  notes: string;
  signedName: string;
  decidedAt: Date | null;
  items: { kind: Kind; description: string; unit: string; qty: number; unitCents: number }[];
  job: { number: number; title: string; address: string; description: string; client: { name: string; company: string; email: string; phone: string } };
};

export async function quotePdf(q: PdfQuote) {
  const c = await start(`Quote Q-${q.number}`);
  heading(c, "Quote", `Q-${q.number}`, [`Date: ${longDate(q.createdAt)}`, ...(q.validUntil ? [`Valid until: ${longDate(q.validUntil)}`] : [])]);
  const cl = q.job.client;
  twoBlocks(c, ["Prepared for", [cl.name, ...(cl.company ? [cl.company] : []), q.job.address, [cl.phone, cl.email].filter(Boolean).join("  ·  ")]], ["Project", [`${q.job.title}  (J-${q.job.number})`, q.job.description]]);

  // Table
  const cols = { qty: W - M - 190, price: W - M - 90, amount: W - M };
  const head = () => {
    c.page.drawRectangle({ x: M, y: c.y - 6, width: W - 2 * M, height: 20, color: PAPER });
    text(c, "ITEM", M + 8, 7.5, { bold: true, color: SOFT });
    text(c, "QTY", cols.qty, 7.5, { bold: true, color: SOFT, right: true });
    text(c, "UNIT PRICE", cols.price, 7.5, { bold: true, color: SOFT, right: true });
    text(c, "AMOUNT", cols.amount - 8, 7.5, { bold: true, color: SOFT, right: true });
    c.y -= 24;
  };
  head();
  for (const kind of ["LABOR", "MATERIAL", "OTHER"] as Kind[]) {
    const items = q.items.filter((i) => i.kind === kind);
    if (!items.length) continue;
    ensure(c, 40);
    text(c, KIND_LABEL[kind], M + 8, 9, { bold: true });
    c.y -= 16;
    for (const i of items) {
      const lines = wrap(c.font, i.description, 9.5, cols.qty - M - 70);
      ensure(c, lines.length * 12 + 8);
      text(c, lines[0], M + 8, 9.5);
      text(c, `${qtyText(i.qty)} ${i.unit}`, cols.qty, 9.5, { color: SOFT, right: true });
      text(c, money(i.unitCents), cols.price, 9.5, { color: SOFT, right: true });
      text(c, money(lineCents(i)), cols.amount - 8, 9.5, { right: true });
      for (const l of lines.slice(1)) {
        c.y -= 12;
        text(c, l, M + 8, 9.5);
      }
      c.y -= 6;
      c.page.drawLine({ start: { x: M, y: c.y + 2 }, end: { x: W - M, y: c.y + 2 }, thickness: 0.5, color: LINE });
      c.y -= 12;
    }
    c.y -= 4;
  }

  // Totals
  const t = quoteTotals(q.items, q.taxBp);
  ensure(c, 120);
  const rows: [string, string, boolean?][] = [
    ["Labor", money(t.labor)],
    ["Materials", money(t.materials)],
    ...(t.other ? [["Other", money(t.other)] as [string, string]] : []),
    ["Subtotal", money(t.subtotal)],
    [`Sales tax ${(q.taxBp / 100).toFixed(2)}% on materials`, money(t.tax)],
  ];
  for (const [l, v] of rows) {
    text(c, l, W - M - 230, 9.5, { color: SOFT });
    text(c, v, W - M - 8, 9.5, { right: true });
    c.y -= 15;
  }
  c.y -= 14;
  c.page.drawRectangle({ x: W - M - 240, y: c.y - 10, width: 240, height: 28, color: INK });
  c.y -= 1;
  text(c, "TOTAL", W - M - 230, 9, { bold: true, color: rgb(1, 1, 1) });
  text(c, money(t.total), W - M - 8, 14, { bold: true, color: rgb(1, 1, 1), right: true });
  c.y -= 30;
  if (q.depositPct > 0) {
    text(c, `Deposit on signing (${q.depositPct}%): ${money(depositCents(t.total, q.depositPct))}`, W - M - 8, 9, { color: SOFT, right: true });
    c.y -= 26;
  }

  if (q.notes.trim()) {
    ensure(c, 60);
    text(c, "NOTES", M, 7.5, { bold: true, color: SOFT });
    for (const l of wrap(c.font, q.notes, 9, W - 2 * M)) {
      c.y -= 12.5;
      ensure(c, 14);
      text(c, l, M, 9, { color: SOFT });
    }
    c.y -= 26;
  }

  ensure(c, 70);
  if (q.status === "ACCEPTED" && q.signedName) {
    text(c, "ACCEPTED AND SIGNED ONLINE", M, 7.5, { bold: true, color: SOFT });
    c.y -= 22;
    c.page.drawText(safe(q.signedName), { x: M, y: c.y, size: 18, font: await c.doc.embedFont(StandardFonts.TimesRomanItalic), color: INK });
    c.y -= 8;
    c.page.drawLine({ start: { x: M, y: c.y }, end: { x: M + 240, y: c.y }, thickness: 0.8, color: INK });
    c.y -= 12;
    text(c, `${q.signedName}${q.decidedAt ? `  ·  ${longDate(q.decidedAt)}` : ""}`, M, 8.5, { color: SOFT });
  } else {
    text(c, "To accept, sign online from your client portal link, or sign here:", M, 9, { color: SOFT });
    c.y -= 34;
    c.page.drawLine({ start: { x: M, y: c.y }, end: { x: M + 240, y: c.y }, thickness: 0.8, color: INK });
    c.page.drawLine({ start: { x: M + 290, y: c.y }, end: { x: W - M, y: c.y }, thickness: 0.8, color: INK });
    c.y -= 12;
    text(c, "Signature", M, 8, { color: SOFT });
    text(c, "Date", M + 290, 8, { color: SOFT });
  }
  footer(c);
  return c.doc.save();
}

export type PdfInvoice = {
  number: number;
  kind: string;
  status: string;
  description: string;
  amountCents: number;
  dueDate: Date;
  sentAt: Date | null;
  createdAt: Date;
  paidAt: Date | null;
  client: { name: string; company: string; email: string; phone: string; address: string };
  job: { number: number; title: string; address: string };
};

export async function invoicePdf(inv: PdfInvoice) {
  const c = await start(`Invoice INV-${inv.number}`);
  const paid = inv.status === "PAID";
  heading(c, paid ? "Receipt" : "Invoice", `INV-${inv.number}`, [`Issued: ${longDate(inv.sentAt ?? inv.createdAt)}`, paid && inv.paidAt ? `Paid: ${longDate(inv.paidAt)}` : `Due: ${longDate(inv.dueDate)}`]);
  twoBlocks(c, ["Bill to", [inv.client.name, ...(inv.client.company ? [inv.client.company] : []), inv.client.address, [inv.client.phone, inv.client.email].filter(Boolean).join("  ·  ")]], ["Project", [`${inv.job.title}  (J-${inv.job.number})`, inv.job.address]]);

  c.page.drawRectangle({ x: M, y: c.y - 6, width: W - 2 * M, height: 20, color: PAPER });
  text(c, "DESCRIPTION", M + 8, 7.5, { bold: true, color: SOFT });
  text(c, "AMOUNT", W - M - 8, 7.5, { bold: true, color: SOFT, right: true });
  c.y -= 26;
  text(c, inv.description, M + 8, 10);
  text(c, money(inv.amountCents), W - M - 8, 10, { right: true });
  c.y -= 12;
  c.page.drawLine({ start: { x: M, y: c.y }, end: { x: W - M, y: c.y }, thickness: 0.5, color: LINE });
  c.y -= 34;
  c.page.drawRectangle({ x: W - M - 240, y: c.y - 10, width: 240, height: 28, color: paid ? rgb(0.07, 0.57, 0.29) : INK });
  c.y -= 1;
  text(c, paid ? "PAID" : "AMOUNT DUE", W - M - 230, 9, { bold: true, color: rgb(1, 1, 1) });
  text(c, money(inv.amountCents), W - M - 8, 14, { bold: true, color: rgb(1, 1, 1), right: true });
  c.y -= 50;
  if (!paid) {
    text(c, "HOW TO PAY", M, 7.5, { bold: true, color: SOFT });
    for (const l of ["Online: open your client portal link and press Pay now (card, Apple Pay or Google Pay).", "Check: payable to Harbor & Pine Renovations, with the invoice number on the memo line."]) {
      c.y -= 14;
      text(c, l, M, 9.5);
    }
  } else {
    text(c, "Thank you for your payment.", M, 10, { bold: true });
  }
  footer(c);
  return c.doc.save();
}
