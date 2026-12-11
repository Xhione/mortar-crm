"use client";

import { useActionState, useState } from "react";
import { createJob, type FormState } from "../actions";
import { Button, Field, inputClass } from "@/components/ui";

const EXAMPLES = [
  "Tear out the old tub surround in an 8x10 bathroom, retile floor and shower walls, new vanity and toilet.",
  "Install luxury vinyl plank in the basement, about 600 sq ft, with new baseboard.",
  "Build a 12x16 composite deck off the back door. Permit needed.",
];

export function JobForm({ clients, selected }: { clients: { id: string; name: string; address: string }[]; selected?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createJob, {});
  const f = state.fields ?? {};
  const [clientId, setClientId] = useState(f.clientId ?? selected ?? "new");
  const [address, setAddress] = useState(f.address ?? clients.find((c) => c.id === selected)?.address ?? "");
  const [description, setDescription] = useState(f.description ?? "");

  return (
    <form action={action} className="grid gap-5">
      <Field label="Client">
        <select
          name="clientId"
          value={clientId}
          onChange={(e) => {
            setClientId(e.target.value);
            const c = clients.find((c) => c.id === e.target.value);
            setAddress(c?.address ?? "");
          }}
          className={inputClass}
        >
          <option value="new">+ New client</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>
      {clientId === "new" && (
        <div className="grid gap-4 border-l-2 border-orange pl-4 sm:grid-cols-3">
          <Field label="Name">
            <input name="newName" defaultValue={f.newName} required className={inputClass} />
          </Field>
          <Field label="Email">
            <input name="newEmail" type="email" defaultValue={f.newEmail} className={inputClass} />
          </Field>
          <Field label="Phone">
            <input name="newPhone" type="tel" defaultValue={f.newPhone} className={inputClass} />
          </Field>
        </div>
      )}
      <Field label="Job title" hint="Short, like “Hall bathroom remodel”">
        <input name="title" defaultValue={f.title} required maxLength={100} className={inputClass} />
      </Field>
      <Field label="Site address">
        <input name="address" value={address} onChange={(e) => setAddress(e.target.value)} required className={inputClass} />
      </Field>
      <Field label="What does the client want?" hint="Write it like the client said it. Sizes help: the quote draft reads them.">
        <textarea name="description" value={description} onChange={(e) => setDescription(e.target.value)} required rows={5} maxLength={2000} className={inputClass} />
      </Field>
      <div className="-mt-2 flex flex-wrap gap-2">
        {EXAMPLES.map((e) => (
          <button key={e} type="button" onClick={() => setDescription(e)} className="border border-line bg-paper px-2 py-1 text-left text-xs text-ink-soft hover:border-ink hover:text-ink">
            {e.slice(0, 48)}…
          </button>
        ))}
      </div>
      {state.error && <p className="text-sm font-medium text-red">{state.error}</p>}
      <div>
        <Button disabled={pending}>{pending ? "Saving…" : "Create job"}</Button>
      </div>
    </form>
  );
}
