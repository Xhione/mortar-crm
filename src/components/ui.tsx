import Link from "next/link";
import { STAGE_LABEL, STAGE_TONE, type Stage } from "@/lib/stages";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

type Variant = "orange" | "ink" | "paper";
const VARIANT: Record<Variant, string> = {
  orange: "bg-orange text-white",
  ink: "bg-ink text-white",
  paper: "bg-panel text-ink hover:bg-orange-soft",
};
const SIZE = { sm: "h-8 px-3 text-[13px]", md: "h-10 px-4 text-sm", lg: "h-12 px-6 text-[15px]" };

export function Button({
  variant = "orange",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: keyof typeof SIZE }) {
  return <button {...props} className={cx("btn", VARIANT[variant], SIZE[size], className)} />;
}

export function ButtonLink({
  variant = "orange",
  size = "md",
  className,
  ...props
}: React.ComponentProps<typeof Link> & { variant?: Variant; size?: keyof typeof SIZE }) {
  return <Link {...props} className={cx("btn", VARIANT[variant], SIZE[size], className)} />;
}

/** Plain text-style action ("Edit", "Cancel") */
export function QuietLink({ className, ...props }: React.ComponentProps<typeof Link>) {
  return <Link {...props} className={cx("text-sm font-medium text-ink-soft underline-offset-4 hover:text-ink hover:underline", className)} />;
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cx("border border-line bg-panel", className)} />;
}

export function CardHead({ title, action, hint }: { title: string; action?: React.ReactNode; hint?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
      <div>
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {hint && <p className="text-xs text-ink-faint">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

export function Label({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return <span {...props} className={cx("font-mono text-[10.5px] font-medium tracking-[0.12em] text-ink-faint uppercase", className)} />;
}

export function StagePill({ stage, className }: { stage: Stage; className?: string }) {
  return <span className={cx("inline-flex items-center px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap", STAGE_TONE[stage], className)}>{STAGE_LABEL[stage]}</span>;
}

const STATUS_TONE: Record<string, string> = {
  DRAFT: "bg-[#ecebe6] text-[#4b4f59]",
  SENT: "bg-[#eef1ff] text-[#2453ff]",
  ACCEPTED: "bg-[#e6f6ec] text-[#127a3a]",
  DECLINED: "bg-[#fdecec] text-[#c4342b]",
  PAID: "bg-[#e6f6ec] text-[#127a3a]",
  OVERDUE: "bg-[#fdecec] text-[#c4342b]",
  VOID: "bg-[#ecebe6] text-[#8b909c] line-through",
};

export function StatusPill({ status }: { status: string }) {
  const label = status.charAt(0) + status.slice(1).toLowerCase();
  return <span className={cx("inline-flex items-center px-2 py-0.5 text-[11.5px] font-semibold", STATUS_TONE[status] ?? STATUS_TONE.DRAFT)}>{label}</span>;
}

export function PageHeader({ kicker, title, children }: { kicker?: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        {kicker && <Label>{kicker}</Label>}
        <h1 className="mt-1 text-[28px] leading-tight font-semibold tracking-[-0.02em]">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </div>
  );
}

export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cx("block", className)}>
      <Label className="mb-1.5 block">{label}</Label>
      {children}
      {error ? <span className="mt-1 block text-xs font-medium text-red">{error}</span> : hint ? <span className="mt-1 block text-xs text-ink-faint">{hint}</span> : null}
    </label>
  );
}

export const inputClass =
  "w-full border border-line-strong bg-panel px-3 py-2 text-sm outline-none transition placeholder:text-ink-faint focus:border-ink focus:shadow-[2px_2px_0_var(--color-ink)]";

export function Empty({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="blueprint flex flex-col items-center border border-dashed border-line-strong px-6 py-12 text-center">
      <p className="font-semibold">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-ink-soft">{text}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

export function Avatar({ name, color, size = 28 }: { name: string; color: string; size?: number }) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
  return (
    <span title={name} className="inline-grid shrink-0 place-items-center font-mono text-[10px] font-bold text-white ring-2 ring-panel" style={{ width: size, height: size, background: color }}>
      {initials}
    </span>
  );
}

/** Mortar logo: three offset bricks */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden>
      <rect x="2" y="4" width="14" height="6" fill="currentColor" />
      <rect x="18" y="4" width="8" height="6" fill="#ff5b14" />
      <rect x="2" y="12" width="6" height="6" fill="currentColor" />
      <rect x="10" y="12" width="16" height="6" fill="currentColor" />
      <rect x="2" y="20" width="14" height="6" fill="currentColor" />
      <rect x="18" y="20" width="8" height="6" fill="currentColor" />
    </svg>
  );
}

export { cx };
