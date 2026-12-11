import Link from "next/link";
import { ArrowRight, CalendarDays, FileSignature, HardHat, LayoutGrid, Receipt, Sparkles, UserRound } from "lucide-react";
import { Label, Logo } from "@/components/ui";

const FEATURES = [
  { Icon: LayoutGrid, title: "Every job on one board", text: "From the first call to the last payment. Drag a card when a job moves on, and see what is stuck at a glance." },
  { Icon: Sparkles, title: "Quotes drafted for you", text: "Paste what the client asked for. Mortar picks the items from your own price book and works out the quantities. You check and send." },
  { Icon: FileSignature, title: "Signed online, deposit paid", text: "The client reads the quote on their phone, signs with their name and pays the deposit in the same minute." },
  { Icon: CalendarDays, title: "Crews where they should be", text: "A week view of who is on which site, with a warning when someone is booked twice." },
  { Icon: Receipt, title: "Invoices that get paid", text: "Deposit, progress and final invoices from the quote. Clients pay by card; overdue ones show up on your dashboard." },
  { Icon: UserRound, title: "A portal for each client", text: "One private link with their quotes, invoices and job progress. No account, no password, no app to install." },
];

const STEPS = [
  ["Lead comes in", "Name, address and what they want. Thirty seconds."],
  ["Quote in minutes", "AI draft from your price book, PDF ready to send."],
  ["Client signs", "E-signature and deposit from the portal link."],
  ["Crew on site", "Dates, crew and site notes on everyone's phone."],
  ["Paid and closed", "Final invoice, card payment, job closes itself."],
];

export default function Home() {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-line bg-paper/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <Link href="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
            <Logo className="size-7 text-ink" /> Mortar
          </Link>
          <nav className="flex items-center gap-5 text-sm">
            <a href="#features" className="hidden text-ink-soft hover:text-ink sm:block">
              Features
            </a>
            <a href="#how" className="hidden text-ink-soft hover:text-ink sm:block">
              How it works
            </a>
            <Link href="/login" className="btn h-9 bg-ink px-4 text-white">
              Live demo
            </Link>
          </nav>
        </div>
      </header>

      <section className="blueprint border-b border-line">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-[1fr_1.05fr] lg:py-24">
          <div className="rise">
            <Label>CRM for renovation contractors</Label>
            <h1 className="mt-4 text-[clamp(40px,6vw,72px)] leading-[0.98] font-semibold tracking-[-0.045em]">
              Quote it, book it, <span className="text-orange">get paid.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg text-ink-soft">Mortar runs the office side of a remodeling company: leads, quotes with e-signature, crew schedule, invoices and a portal for every client.</p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link href="/login" className="btn h-12 bg-orange px-6 text-[15px] text-white">
                Try the live demo <ArrowRight className="size-4" />
              </Link>
              <span className="text-sm text-ink-soft">No sign-up · pick a role and click around</span>
            </div>
          </div>
          <HeroPreview />
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-5 py-20">
        <Label>What it does</Label>
        <h2 className="mt-3 max-w-2xl text-[clamp(28px,3.6vw,42px)] leading-[1.05] font-semibold tracking-[-0.03em]">Less time at the kitchen table with spreadsheets. More time on site.</h2>
        <div className="mt-10 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ Icon, title, text }) => (
            <div key={title} className="bg-panel p-6">
              <span className="grid size-10 place-items-center bg-ink text-white">
                <Icon className="size-5" />
              </span>
              <h3 className="mt-5 font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="border-y border-line bg-ink text-white">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <Label className="text-white/50">How a job flows</Label>
          <ol className="mt-8 grid gap-6 md:grid-cols-5">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="border-t-2 border-white/15 pt-4 first:border-orange">
                <span className="font-mono text-xs text-orange">0{i + 1}</span>
                <p className="mt-2 font-semibold">{t}</p>
                <p className="mt-1 text-sm text-white/60">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
          <div>
            <Label>Three roles</Label>
            <h2 className="mt-3 text-[clamp(28px,3.6vw,42px)] leading-[1.05] font-semibold tracking-[-0.03em]">Everyone sees what they need. Nothing more.</h2>
            <p className="mt-4 text-ink-soft">The crew gets their jobs, addresses and notes on the phone, without prices. The office runs quotes and invoices. Only the owner changes the price book.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ["Owner", "Money, pipeline, price book, team"],
              ["Office", "Leads, quotes, invoices, schedule"],
              ["Crew", "Own jobs only, no prices"],
            ].map(([r, d], i) => (
              <div key={r} className="border-[1.5px] border-ink bg-panel p-5 shadow-[3px_3px_0_var(--color-ink)]">
                {i === 2 ? <HardHat className="size-5 text-orange" /> : <span className="font-mono text-xs text-orange">0{i + 1}</span>}
                <p className="mt-3 font-semibold">{r}</p>
                <p className="mt-1 text-sm text-ink-soft">{d}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-16 flex flex-wrap items-center justify-between gap-6 border-[1.5px] border-ink bg-orange-soft p-8">
          <div>
            <p className="text-2xl font-semibold tracking-[-0.02em]">See it with a real-looking company.</p>
            <p className="mt-1 text-ink-soft">Harbor &amp; Pine Renovations: a full pipeline, crews on site, quotes waiting for signatures. Reset every night.</p>
          </div>
          <Link href="/login" className="btn h-12 bg-ink px-6 text-[15px] text-white">
            Open the demo <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 font-mono text-[11px] text-ink-faint">
          <span>Mortar · portfolio project · fictional company and data</span>
          <span>Next.js · PostgreSQL · Prisma · Auth.js · Stripe · Gemini</span>
        </div>
      </footer>
    </div>
  );
}

/** A small, static picture of the app for the hero. */
function HeroPreview() {
  const cols = [
    { name: "New lead", dot: "bg-blue", cards: [["Window replacement", "Brooks Rentals", "$4.2k"]] },
    { name: "Estimating", dot: "bg-amber", cards: [["Basement LVP", "Dev Patel", "$7.9k"], ["Repaint 3 bedrooms", "Linh Nguyen", "$1.9k"]] },
    { name: "In progress", dot: "bg-orange", cards: [["Hall bathroom", "Grace Chen", "$5.3k"]] },
  ];
  return (
    <div className="rise relative" style={{ "--d": "120ms" } as React.CSSProperties} aria-hidden>
      <div className="border-[1.5px] border-ink bg-panel shadow-[8px_8px_0_var(--color-ink)]">
        <div className="flex items-center gap-1.5 border-b border-line px-3 py-2">
          <span className="size-2.5 rounded-full bg-line-strong" />
          <span className="size-2.5 rounded-full bg-line-strong" />
          <span className="size-2.5 rounded-full bg-line-strong" />
          <span className="ml-3 font-mono text-[10px] text-ink-faint">mortar / jobs</span>
        </div>
        <div className="grid grid-cols-3 gap-2 bg-[#eeebe3] p-3">
          {cols.map((c) => (
            <div key={c.name} className="min-w-0">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold">
                <span className={`size-1.5 ${c.dot}`} /> {c.name}
              </p>
              <div className="space-y-2">
                {c.cards.map(([t, n, v]) => (
                  <div key={t} className="border border-line bg-panel p-2">
                    <p className="truncate text-[11.5px] font-semibold">{t}</p>
                    <p className="truncate text-[10px] text-ink-soft">{n}</p>
                    <p className="mt-1.5 font-mono text-[10px] font-semibold">{v}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="absolute -bottom-14 -left-4 w-56 border-[1.5px] border-ink bg-panel p-3 shadow-[4px_4px_0_var(--color-ink)] sm:-left-8">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold text-green">
          <FileSignature className="size-3.5" /> Quote signed
        </p>
        <p className="mt-1 font-serif text-lg italic">Grace Chen</p>
        <p className="font-mono text-[10px] text-ink-soft">Deposit $1,581 paid · 2 min ago</p>
      </div>
      <div className="absolute -top-5 -right-2 border-[1.5px] border-ink bg-orange px-3 py-2 text-white shadow-[4px_4px_0_var(--color-ink)] sm:-right-6">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold">
          <Sparkles className="size-3.5" /> AI draft: 12 lines
        </p>
      </div>
    </div>
  );
}
