import { money } from "@/lib/money";

/** Six monthly bars. One series, so no legend; the current month carries a direct label. */
export function RevenueChart({ months }: { months: { label: string; cents: number }[] }) {
  const max = Math.max(...months.map((m) => m.cents), 1);
  const top = Math.ceil(max / 500_000) * 500_000 || 500_000; // round the axis up to $5k
  const ticks = [top, top / 2, 0];
  return (
    <div className="px-5 pt-5 pb-4">
      <div className="relative h-56">
        {ticks.map((t) => (
          <div key={t} className="absolute inset-x-0 flex items-center gap-2" style={{ bottom: `${(t / top) * 100}%` }}>
            <span className="w-10 text-right font-mono text-[10px] text-ink-faint">{t >= 100_000 ? `$${Number((t / 100_000).toFixed(1))}k` : money(t, true)}</span>
            <span className={`h-px flex-1 ${t === 0 ? "bg-line-strong" : "bg-line"}`} />
          </div>
        ))}
        <div className="absolute inset-y-0 right-0 left-12 flex items-end gap-[6%] px-[3%]">
          {months.map((m, i) => {
            const last = i === months.length - 1;
            return (
              <div key={m.label} className="group relative flex h-full flex-1 flex-col justify-end" tabIndex={0} aria-label={`${m.label}: ${money(m.cents)}`}>
                <span className={`pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 -translate-y-full bg-ink px-2 py-1 font-mono text-[11px] whitespace-nowrap text-white transition ${last ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus:opacity-100"}`} style={{ bottom: `calc(${(m.cents / top) * 100}% + 6px)` }}>
                  {money(m.cents, true)}
                </span>
                <div className={`w-full rounded-t-[4px] transition-colors ${last ? "bg-orange" : "bg-ink/80 group-hover:bg-ink"}`} style={{ height: `${Math.max((m.cents / top) * 100, m.cents ? 1.5 : 0)}%` }} />
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-2 ml-12 flex gap-[6%] px-[3%]">
        {months.map((m, i) => (
          <span key={m.label} className={`flex-1 text-center font-mono text-[10.5px] ${i === months.length - 1 ? "font-semibold text-ink" : "text-ink-faint"}`}>
            {m.label}
          </span>
        ))}
      </div>
    </div>
  );
}
