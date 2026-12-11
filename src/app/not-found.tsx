import Link from "next/link";
import { Logo } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="blueprint grid min-h-dvh place-items-center px-5">
      <div className="max-w-md text-center">
        <Logo className="mx-auto size-10 text-ink" />
        <p className="mt-6 font-mono text-sm text-orange">404</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">Nothing built here yet.</h1>
        <p className="mt-3 text-ink-soft">The page was moved, deleted, or the link is not quite right.</p>
        <div className="mt-7 flex justify-center gap-3">
          <Link href="/" className="btn h-10 bg-panel px-4 text-sm">
            Home
          </Link>
          <Link href="/app" className="btn h-10 bg-ink px-4 text-sm text-white">
            Open the app
          </Link>
        </div>
      </div>
    </main>
  );
}
