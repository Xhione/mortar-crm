"use client";

import { useActionState, useState } from "react";
import { acceptQuote, declineQuote, type SignState } from "@/app/portal/actions";
import { Button, Field, inputClass } from "@/components/ui";
import { money } from "@/lib/money";

export function SignForm({ token, quoteId, total, deposit }: { token: string; quoteId: string; total: number; deposit: number }) {
  const [state, action, pending] = useActionState<SignState, FormData>(acceptQuote.bind(null, token, quoteId), {});
  const [name, setName] = useState("");
  const [declining, setDeclining] = useState(false);
  return (
    <div className="border-[1.5px] border-ink bg-panel shadow-[4px_4px_0_var(--color-ink)]">
      <form action={action} className="grid gap-4 p-6">
        <h2 className="text-lg font-semibold">Accept and sign</h2>
        <Field label="Your full name" hint="Typing your name is your electronic signature.">
          <input name="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required maxLength={80} className={inputClass} />
        </Field>
        {name.trim().length >= 3 && <p className="border-b border-ink pb-1 font-serif text-3xl italic">{name}</p>}
        <label className="flex items-start gap-2.5 text-sm">
          <input type="checkbox" name="agree" className="mt-1 accent-orange" required />
          <span>
            I accept this quote for <b>{money(total)}</b> and agree to pay a deposit of <b>{money(deposit)}</b> to book the work.
          </span>
        </label>
        {state.error && <p className="text-sm font-medium text-red">{state.error}</p>}
        <Button size="lg" disabled={pending}>
          {pending ? "Signing…" : "Sign the quote"}
        </Button>
      </form>
      <div className="border-t border-line px-6 py-4">
        {declining ? (
          <form action={declineQuote.bind(null, token, quoteId)} className="grid gap-2">
            <Field label="Anything we should know? (optional)">
              <textarea name="reason" rows={2} maxLength={300} className={inputClass} placeholder="Too expensive, chose someone else, timing…" />
            </Field>
            <div className="flex gap-2">
              <Button size="sm" variant="paper">
                Decline the quote
              </Button>
              <button type="button" onClick={() => setDeclining(false)} className="px-2 text-xs text-ink-soft hover:text-ink">
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <button type="button" onClick={() => setDeclining(true)} className="text-sm text-ink-soft underline-offset-4 hover:text-ink hover:underline">
            Not going ahead? Let us know
          </button>
        )}
      </div>
    </div>
  );
}
