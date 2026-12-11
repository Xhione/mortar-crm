import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, HardHat, Briefcase, Crown, ExternalLink } from "lucide-react";
import { demoEnabled } from "@/auth";
import { Label, Logo } from "@/components/ui";
import { demoLogin } from "./actions";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

const ROLES = [
  { role: "OWNER", name: "Maya Torres", title: "Owner", Icon: Crown, text: "Everything: money, pipeline, price book, team." },
  { role: "OFFICE", name: "Leo Grant", title: "Office manager", Icon: Briefcase, text: "Leads, quotes, invoices and the schedule." },
  { role: "CREW", name: "Jake Miller", title: "Lead carpenter", Icon: HardHat, text: "Only his own jobs. No prices, no invoices." },
] as const;

export default function LoginPage() {
  const demo = demoEnabled();
  return (
    <main className="blueprint grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <section className="flex flex-col justify-between border-b border-line p-8 lg:border-r lg:border-b-0 lg:p-14">
        <Link href="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
          <Logo className="size-7 text-ink" /> Mortar
        </Link>
        <div className="my-14 max-w-lg">
          <Label>Harbor &amp; Pine Renovations · demo company</Label>
          <h1 className="mt-4 text-[clamp(34px,4.2vw,54px)] leading-[1.02] font-semibold tracking-[-0.035em]">
            Pick a role and look around. <span className="text-orange">Each one sees a different app.</span>
          </h1>
          <p className="mt-5 text-ink-soft">The demo company has live jobs, quotes waiting for a signature and an overdue invoice. Change anything you like: everything is restored every night.</p>
        </div>
        <p className="font-mono text-[11px] text-ink-faint">Demo project · fictional company and clients · payments in Stripe test mode</p>
      </section>

      <section className="flex items-center justify-center p-6 lg:p-14">
        <div className="w-full max-w-md">
          {demo && (
            <>
              <Label>Try the demo</Label>
              <div className="mt-3 space-y-3">
                {ROLES.map(({ role, name, title, Icon, text }, i) => (
                  <form key={role} action={demoLogin} className="rise" style={{ "--d": `${i * 70}ms` } as React.CSSProperties}>
                    <input type="hidden" name="role" value={role} />
                    <button className="group flex w-full items-center gap-4 border-[1.5px] border-ink bg-panel p-4 text-left shadow-[3px_3px_0_var(--color-ink)] transition hover:-translate-x-px hover:-translate-y-px hover:bg-orange-soft hover:shadow-[4px_4px_0_var(--color-ink)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_var(--color-ink)]">
                      <span className="grid size-11 shrink-0 place-items-center bg-ink text-white transition group-hover:bg-orange">
                        <Icon className="size-5" />
                      </span>
                      <span className="flex-1">
                        <span className="block font-semibold">
                          {title} <span className="font-normal text-ink-faint">· {name}</span>
                        </span>
                        <span className="block text-[13px] text-ink-soft">{text}</span>
                      </span>
                      <ArrowRight className="size-4 text-ink-faint transition group-hover:translate-x-0.5 group-hover:text-ink" />
                    </button>
                  </form>
                ))}
                <Link
                  href="/portal/demo-chen"
                  className="rise flex items-center justify-between border-[1.5px] border-dashed border-ink-faint px-4 py-3 text-sm transition hover:border-ink hover:bg-panel"
                  style={{ "--d": "210ms" } as React.CSSProperties}
                >
                  <span>
                    <span className="font-semibold">Client portal</span> <span className="text-ink-soft">· what Grace Chen sees from her link</span>
                  </span>
                  <ExternalLink className="size-4 text-ink-faint" />
                </Link>
              </div>
              <div className="my-8 flex items-center gap-3">
                <span className="h-px flex-1 bg-line-strong" />
                <Label>or staff login</Label>
                <span className="h-px flex-1 bg-line-strong" />
              </div>
            </>
          )}
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
