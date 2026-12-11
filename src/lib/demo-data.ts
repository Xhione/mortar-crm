import type { PrismaClient } from "@/generated/prisma/client";
import { buildEstimate, type PriceBookItem } from "@/lib/estimate";
import { depositCents, money, quoteTotals } from "@/lib/money";
import { CLIENTS, HISTORY, JOBS, PRICE_BOOK, TEAM } from "@/lib/sample-data";

const DAY = 86_400_000;
/** Midnight UTC, `offset` days from today. Job dates are whole days. */
export const day = (offset: number, now = new Date()) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) + offset * DAY);
/** Crews work Monday to Friday: a weekend start moves to a weekday (back for past starts, forward for future ones), and the end skips weekends. */
function workSpan(startOffset: number, days: number) {
  let start = day(startOffset);
  const step = startOffset <= 0 ? -DAY : DAY;
  while (start.getUTCDay() === 0 || start.getUTCDay() === 6) start = new Date(start.getTime() + step);
  let end = start;
  for (let left = days - 1; left > 0; ) {
    end = new Date(end.getTime() + DAY);
    if (end.getUTCDay() !== 0 && end.getUTCDay() !== 6) left--;
  }
  return { start, end };
}
const at = (offset: number, hour: number) => new Date(day(offset).getTime() + hour * 3_600_000);

/** Team accounts behind the demo buttons. They have no password, so they can only be used through demo login. */
export async function writeTeam(db: PrismaClient) {
  for (const u of TEAM) {
    await db.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, color: u.color, demo: true },
      create: { email: u.email, name: u.name, role: u.role, color: u.color, passwordHash: "!", demo: true },
    });
  }
}

/**
 * Wipes clients (and with them jobs, quotes, invoices and activity) and the price book,
 * then writes the demo company again. Only for the seed and the nightly demo reset.
 */
export async function writeDemo(db: PrismaClient) {
  await writeTeam(db);
  const users = new Map((await db.user.findMany({ where: { email: { in: TEAM.map((t) => t.email) } } })).map((u) => [TEAM.find((t) => t.email === u.email)!.key, u]));

  await db.client.deleteMany({});
  await db.priceItem.deleteMany({});
  await db.priceItem.createMany({
    data: PRICE_BOOK.map((p) => ({ name: p.name, kind: p.kind, unit: p.unit, unitCents: Math.round(p.price * 100), keywords: p.keywords, trade: p.trade })),
  });
  const book: PriceBookItem[] = await db.priceItem.findMany();

  const clients = new Map<string, { id: string; name: string }>();
  for (const c of CLIENTS) {
    const row = await db.client.create({
      data: { name: c.name, company: c.company ?? "", email: c.email, phone: c.phone, address: c.address, notes: c.notes ?? "", portalToken: `demo-${c.key}`, sample: true, createdAt: day(-200) },
    });
    clients.set(c.key, row);
  }

  let invoiceNo = 3001;
  const office = users.get("leo")!;

  const writeJob = async (j: {
    n: number;
    client: string;
    title: string;
    description: string;
    stage: (typeof JOBS)[number]["stage"];
    start?: number;
    days?: number;
    crew?: string[];
    quote?: (typeof JOBS)[number]["quote"];
    quoteSentAgo?: number;
    invoices?: (typeof JOBS)[number]["invoices"];
    notes?: (typeof JOBS)[number]["notes"];
  }) => {
    const client = clients.get(j.client)!;
    const createdAgo = (j.quoteSentAgo ?? 3) + 3;
    const span = j.start !== undefined ? workSpan(j.start, j.days ?? 1) : null;
    const job = await db.job.create({
      data: {
        number: j.n,
        title: j.title,
        description: j.description,
        address: CLIENTS.find((c) => c.key === j.client)!.address,
        stage: j.stage,
        startDate: span?.start ?? null,
        endDate: span?.end ?? null,
        clientId: client.id,
        sample: true,
        createdAt: at(-createdAgo, 15),
        crew: { create: (j.crew ?? []).map((k) => ({ userId: users.get(k)!.id })) },
      },
    });
    const log = (ago: number, hour: number, kind: string, text: string, userId?: string) =>
      db.activity.create({ data: { kind, text, jobId: job.id, clientId: client.id, userId, createdAt: at(-ago, hour) } });

    await log(createdAgo, 15, "lead", `New request from ${client.name}: ${j.title}`, office.id);
    if (!j.quote) return;

    const est = buildEstimate(j.description, book);
    const totals = quoteTotals(est.lines, 825);
    const sentAt = j.quoteSentAgo !== undefined && j.quote !== "DRAFT" ? at(-j.quoteSentAgo, 10) : null;
    const decided = j.quote === "ACCEPTED" || j.quote === "DECLINED";
    const quoteNo = j.n + 1000;
    await db.quote.create({
      data: {
        number: quoteNo,
        jobId: job.id,
        status: j.quote,
        notes: "Price includes all labor, materials and cleanup listed. Any hidden damage found after demolition is quoted separately before work continues.",
        validUntil: sentAt ? new Date(sentAt.getTime() + 30 * DAY) : day(30),
        sentAt,
        decidedAt: decided && j.quoteSentAgo ? at(-j.quoteSentAgo + 2, 19) : null,
        signedName: j.quote === "ACCEPTED" ? client.name : "",
        createdAt: at(-createdAgo + 1, 11),
        items: { create: est.lines.map((l, i) => ({ kind: l.kind, description: l.description, unit: l.unit, qty: l.qty, unitCents: l.unitCents, position: i })) },
      },
    });
    if (sentAt) await log(j.quoteSentAgo!, 10, "quote", `Quote Q-${quoteNo} sent: ${money(totals.total)}`, office.id);
    if (j.quote === "ACCEPTED") await log(j.quoteSentAgo! - 2, 19, "accepted", `${client.name} accepted quote Q-${quoteNo} and signed online`);
    if (j.quote === "DECLINED") await log(j.quoteSentAgo! - 2, 19, "declined", `${client.name} declined quote Q-${quoteNo}`);

    let billed = 0;
    for (const [i, inv] of (j.invoices ?? []).entries()) {
      const last = i === (j.invoices ?? []).length - 1 && inv.kind === "FINAL";
      const amount = last ? totals.total - billed : inv.kind === "DEPOSIT" ? depositCents(totals.total, inv.pct) : Math.round((totals.total * inv.pct) / 100);
      billed += amount;
      const paid = inv.paidAgo !== undefined;
      const due = paid ? day(-inv.paidAgo! + 1) : day(inv.dueIn ?? 14);
      const label = inv.kind === "DEPOSIT" ? `Deposit (${inv.pct}%)` : inv.kind === "PROGRESS" ? `Progress payment (${inv.pct}%)` : "Final payment";
      const number = invoiceNo++;
      await db.invoice.create({
        data: {
          number,
          jobId: job.id,
          clientId: client.id,
          kind: inv.kind,
          description: `${label}: J-${j.n} ${j.title}`,
          amountCents: amount,
          status: inv.draft ? "DRAFT" : paid ? "PAID" : "SENT",
          dueDate: due,
          sentAt: inv.draft ? null : new Date(due.getTime() - 14 * DAY),
          paidAt: paid ? at(-inv.paidAgo!, 14) : null,
          createdAt: new Date(due.getTime() - 14 * DAY),
        },
      });
      if (paid) await log(inv.paidAgo!, 14, "payment", `Payment received: ${money(amount)} for INV-${number}`);
    }
    if (j.start !== undefined && j.start <= 0 && j.stage !== "SCHEDULED") await log(-j.start, 8, "stage", "Crew on site: job started", users.get(j.crew?.[0] ?? "jake")!.id);
    for (const note of j.notes ?? []) await log(note.ago, note.ago === 0 ? 7 : 17, "note", note.text, users.get(note.who)!.id);
  };

  for (const j of JOBS) await writeJob(j);
  for (const [i, h] of HISTORY.entries()) {
    await writeJob({
      n: 1020 + i,
      client: h.client,
      title: h.title,
      description: h.description,
      stage: "CLOSED",
      start: -h.ago - 6,
      days: 5,
      crew: [TEAM[2 + (i % 3)].key],
      quote: "ACCEPTED",
      quoteSentAgo: h.ago + 14,
      invoices: [
        { kind: "DEPOSIT", pct: 30, paidAgo: h.ago + 10 },
        { kind: "FINAL", pct: 70, paidAgo: h.ago },
      ],
    });
  }
}
