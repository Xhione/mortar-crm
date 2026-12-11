"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addNote, updateJob, type FormState } from "../actions";
import { createInvoice, type InvoiceFormState } from "@/app/app/invoices/actions";
import { Avatar, Button, Field, inputClass } from "@/components/ui";
import { money } from "@/lib/money";

export function DetailsForm({
  jobId,
  job,
  crew,
}: {
  jobId: string;
  job: { title: string; address: string; description: string; startDate: string; endDate: string; crewIds: string[] };
  crew: { id: string; name: string; color: string; busy: string | null }[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateJob.bind(null, jobId), {});
  const [dirty, setDirty] = useState(false);
  // A new result from the server: the form is saved
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state.ok) setDirty(false);
  }
  return (
    <form action={action} onChange={() => setDirty(true)} className="grid gap-4">
      <Field label="Title">
        <input name="title" defaultValue={job.title} required className={inputClass} />
      </Field>
      <Field label="Site address">
        <input name="address" defaultValue={job.address} required className={inputClass} />
      </Field>
      <Field label="Scope">
        <textarea name="description" defaultValue={job.description} rows={4} required className={inputClass} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Start">
          <input type="date" name="startDate" defaultValue={job.startDate} className={inputClass} />
        </Field>
        <Field label="Finish">
          <input type="date" name="endDate" defaultValue={job.endDate} className={inputClass} />
        </Field>
      </div>
      <fieldset>
        <legend className="mb-1.5 font-mono text-[10.5px] font-medium tracking-[0.12em] text-ink-faint uppercase">Crew</legend>
        <div className="grid gap-1.5">
          {crew.map((c) => (
            <label key={c.id} className="flex cursor-pointer items-center gap-3 border border-line px-3 py-2 text-sm has-checked:border-ink has-checked:bg-orange-soft">
              <input type="checkbox" name="crew" value={c.id} defaultChecked={job.crewIds.includes(c.id)} className="accent-orange" />
              <Avatar name={c.name} color={c.color} size={22} />
              <span className="flex-1">{c.name}</span>
              {c.busy && <span className="text-[11px] text-amber">also on {c.busy}</span>}
            </label>
          ))}
        </div>
      </fieldset>
      {state.error && <p className="text-sm font-medium text-red">{state.error}</p>}
      <div className="flex items-center gap-3">
        <Button variant="ink" size="sm" disabled={pending}>
          {pending ? "Saving…" : "Save details"}
        </Button>
        {state.ok && !dirty && !pending && <span className="text-xs font-medium text-green">Saved</span>}
      </div>
    </form>
  );
}

export function NoteForm({ jobId, crew }: { jobId: string; crew: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addNote.bind(null, jobId), {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="flex flex-col gap-2 border-b border-line p-4">
      <textarea name="note" rows={2} maxLength={600} placeholder={crew ? "Update from the site: what got done, what you found…" : "Add a note for the team…"} className={inputClass} />
      {state.error && <p className="text-xs font-medium text-red">{state.error}</p>}
      <div>
        <Button size="sm" variant="ink" disabled={pending}>
          {pending ? "Posting…" : "Post note"}
        </Button>
      </div>
    </form>
  );
}

export function InvoiceForm({ jobId, suggestions, dueDefault }: { jobId: string; suggestions: { kind: "DEPOSIT" | "PROGRESS" | "FINAL"; label: string; cents: number }[]; dueDefault: string }) {
  const [state, action, pending] = useActionState<InvoiceFormState, FormData>(createInvoice.bind(null, jobId), {});
  const [kind, setKind] = useState(suggestions[0]?.kind ?? "PROGRESS");
  const [amount, setAmount] = useState(suggestions[0] ? (suggestions[0].cents / 100).toFixed(2) : "");
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state.ok) setOpen(false);
  }
  if (!open)
    return (
      <div className="px-5 py-3">
        <Button size="sm" variant="paper" onClick={() => setOpen(true)}>
          + New invoice
        </Button>
      </div>
    );
  return (
    <form action={action} className="grid gap-3 border-t border-line bg-paper px-5 py-4">
      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => {
                setKind(s.kind);
                setAmount((s.cents / 100).toFixed(2));
              }}
              className="border border-line-strong bg-panel px-2 py-1 text-xs hover:border-ink"
            >
              {s.label}: <b>{money(s.cents)}</b>
            </button>
          ))}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Type">
          <select name="kind" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className={inputClass}>
            <option value="DEPOSIT">Deposit</option>
            <option value="PROGRESS">Progress payment</option>
            <option value="FINAL">Final payment</option>
          </select>
        </Field>
        <Field label="Amount, $">
          <input name="amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className={`${inputClass} tabular`} />
        </Field>
        <Field label="Due">
          <input type="date" name="dueDate" defaultValue={dueDefault} className={inputClass} />
        </Field>
      </div>
      {state.error && <p className="text-xs font-medium text-red">{state.error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" name="send" value="1" disabled={pending}>
          {pending ? "Saving…" : "Send to client"}
        </Button>
        <Button size="sm" variant="paper" disabled={pending}>
          Save as draft
        </Button>
        <button type="button" onClick={() => setOpen(false)} className="px-2 text-xs text-ink-soft hover:text-ink">
          Cancel
        </button>
      </div>
    </form>
  );
}
