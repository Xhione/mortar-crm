import type { Metadata } from "next";
import { Logo } from "@/components/ui";

export const metadata: Metadata = { title: "Your projects", robots: { index: false, follow: false } };

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line bg-panel">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-3">
            <Logo className="size-8 text-ink" />
            <div>
              <p className="leading-tight font-semibold">Harbor &amp; Pine Renovations</p>
              <p className="text-xs text-ink-soft">Client portal</p>
            </div>
          </div>
          <a href="tel:+15035550100" className="shrink-0 whitespace-nowrap text-sm font-medium text-ink-soft hover:text-ink">
            (503) 555-0100
          </a>
        </div>
      </header>
      <div className="border-b border-line bg-orange-soft px-5 py-2 text-center text-[12.5px]">Demo portal of a fictional company. Payments here are simulated, no card needed.</div>
      <main className="mx-auto max-w-4xl px-5 py-8 sm:py-12">{children}</main>
      <footer className="mx-auto max-w-4xl px-5 pb-10 font-mono text-[11px] text-ink-faint">Powered by Mortar · This link is private to you. Please do not share it.</footer>
    </div>
  );
}
