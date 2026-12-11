import { KIND_LABEL, lineCents, money, qtyText, quoteTotals, depositCents, type Kind } from "@/lib/money";
import { longDate } from "@/lib/dates";
import { Label, Logo } from "@/components/ui";

export type QuoteDoc = {
  number: number;
  createdAt: Date;
  validUntil: Date | null;
  taxBp: number;
  depositPct: number;
  notes: string;
  items: { id: string; kind: Kind; description: string; unit: string; qty: number; unitCents: number }[];
  job: { number: number; title: string; address: string; description: string };
  client: { name: string; company: string; email: string; phone: string };
};

/** The quote as the client sees it (portal) and the office sees it once sent. */
export function QuoteDocument({ q }: { q: QuoteDoc }) {
  const totals = quoteTotals(q.items, q.taxBp);
  const kinds: Kind[] = ["LABOR", "MATERIAL", "OTHER"];
  return (
    <article className="border border-line bg-panel">
      <header className="flex flex-wrap items-start justify-between gap-6 border-b border-line p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <Logo className="size-9 text-ink" />
          <div>
            <p className="font-semibold">Harbor &amp; Pine Renovations</p>
            <p className="text-xs text-ink-soft">CCB #000000 (demo) · Portland, OR · (503) 555-0100</p>
          </div>
        </div>
        <div className="text-right">
          <Label>Quote</Label>
          <p className="font-mono text-lg font-semibold">Q-{q.number}</p>
          <p className="text-xs text-ink-soft">
            {longDate(q.createdAt)}
            {q.validUntil && ` · valid until ${longDate(q.validUntil)}`}
          </p>
        </div>
      </header>
      <div className="grid gap-6 border-b border-line p-6 sm:grid-cols-2 sm:p-8">
        <div>
          <Label>Prepared for</Label>
          <p className="mt-1.5 font-semibold">{q.client.name}</p>
          {q.client.company && <p className="text-sm">{q.client.company}</p>}
          <p className="text-sm text-ink-soft">{q.job.address}</p>
        </div>
        <div>
          <Label>Project</Label>
          <p className="mt-1.5 font-semibold">
            {q.job.title} <span className="font-mono text-xs font-normal text-ink-faint">J-{q.job.number}</span>
          </p>
          <p className="text-sm text-ink-soft">{q.job.description}</p>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b border-line text-left">
              <th className="px-6 py-2.5 sm:px-8">
                <Label>Item</Label>
              </th>
              <th className="px-3 py-2.5 text-right">
                <Label>Qty</Label>
              </th>
              <th className="px-3 py-2.5 text-right">
                <Label>Unit price</Label>
              </th>
              <th className="px-6 py-2.5 text-right sm:px-8">
                <Label>Amount</Label>
              </th>
            </tr>
          </thead>
          {kinds.map((k) => {
            const items = q.items.filter((i) => i.kind === k);
            if (!items.length) return null;
            return (
              <tbody key={k}>
                <tr className="bg-paper">
                  <td colSpan={4} className="px-6 py-1.5 text-xs font-semibold sm:px-8">
                    {KIND_LABEL[k]}
                  </td>
                </tr>
                {items.map((i) => (
                  <tr key={i.id} className="border-b border-line last:border-0">
                    <td className="px-6 py-2.5 sm:px-8">{i.description}</td>
                    <td className="tabular px-3 py-2.5 text-right whitespace-nowrap text-ink-soft">
                      {qtyText(i.qty)} {i.unit}
                    </td>
                    <td className="tabular px-3 py-2.5 text-right text-ink-soft">{money(i.unitCents)}</td>
                    <td className="tabular px-6 py-2.5 text-right font-medium sm:px-8">{money(lineCents(i))}</td>
                  </tr>
                ))}
              </tbody>
            );
          })}
        </table>
      </div>
      <div className="grid gap-6 border-t border-line p-6 sm:grid-cols-[1fr_280px] sm:p-8">
        <div className="text-sm whitespace-pre-line text-ink-soft">{q.notes}</div>
        <dl className="space-y-1.5 text-sm">
          {[
            ["Subtotal", money(totals.subtotal)],
            [`Sales tax ${(q.taxBp / 100).toFixed(2)}% (materials)`, money(totals.tax)],
          ].map(([l, v]) => (
            <div key={l} className="flex justify-between gap-4">
              <dt className="text-ink-soft">{l}</dt>
              <dd className="tabular">{v}</dd>
            </div>
          ))}
          <div className="flex items-baseline justify-between gap-4 border-t-[1.5px] border-ink pt-2">
            <dt className="font-semibold">Total</dt>
            <dd className="tabular text-2xl font-semibold tracking-[-0.02em]">{money(totals.total)}</dd>
          </div>
          {q.depositPct > 0 && (
            <div className="flex justify-between gap-4 text-xs text-ink-soft">
              <dt>Deposit on signing ({q.depositPct}%)</dt>
              <dd className="tabular">{money(depositCents(totals.total, q.depositPct))}</dd>
            </div>
          )}
        </dl>
      </div>
    </article>
  );
}
