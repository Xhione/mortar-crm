// Job dates are whole days stored at 00:00 UTC, so they are always formatted in UTC.

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { ...opts, timeZone: "UTC" });
const short = fmt({ month: "short", day: "numeric" });
const long = fmt({ month: "long", day: "numeric", year: "numeric" });
const weekday = fmt({ weekday: "short" });

export const shortDate = (d: Date) => short.format(d);
export const longDate = (d: Date) => long.format(d);
export const weekdayName = (d: Date) => weekday.format(d);

/** "yyyy-mm-dd" for <input type="date"> */
export const inputDate = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : "");

/** "yyyy-mm-dd" → Date at 00:00 UTC, or null */
export function parseInputDate(v: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v ? null : d; // rejects 2026-02-31
}

export function timeAgo(d: Date, now = new Date()) {
  const s = Math.round((now.getTime() - d.getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const days = Math.round(h / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return shortDate(d);
}

/** Monday 00:00 UTC of the week that contains `d`. */
export function weekStart(d: Date) {
  const wd = (d.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - wd));
}

/** Working days (Mon–Fri) from start to end, inclusive. */
export function workingDays(start: Date, end: Date) {
  let n = 0;
  for (let t = start.getTime(); t <= end.getTime(); t += 86_400_000) {
    const wd = new Date(t).getUTCDay();
    if (wd !== 0 && wd !== 6) n++;
  }
  return n;
}
