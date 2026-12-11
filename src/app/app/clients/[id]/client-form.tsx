"use client";

import { useActionState, useState } from "react";
import { updateClient, type ClientFormState } from "../actions";
import { Button, Field, inputClass } from "@/components/ui";

type C = { name: string; company: string; email: string; phone: string; address: string; notes: string };

export function ClientForm({ id, client }: { id: string; client: C }) {
  const [state, action, pending] = useActionState<ClientFormState, FormData>(updateClient.bind(null, id), {});
  const [dirty, setDirty] = useState(false);
  return (
    <form action={action} onChange={() => setDirty(true)} onSubmit={() => setDirty(false)} className="grid gap-4 p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name">
          <input name="name" defaultValue={client.name} required className={inputClass} />
        </Field>
        <Field label="Company">
          <input name="company" defaultValue={client.company} className={inputClass} />
        </Field>
        <Field label="Email">
          <input name="email" type="email" defaultValue={client.email} className={inputClass} />
        </Field>
        <Field label="Phone">
          <input name="phone" type="tel" defaultValue={client.phone} className={inputClass} />
        </Field>
      </div>
      <Field label="Address">
        <input name="address" defaultValue={client.address} className={inputClass} />
      </Field>
      <Field label="Notes for the team" hint="The crew sees these on their jobs.">
        <textarea name="notes" defaultValue={client.notes} rows={3} className={inputClass} />
      </Field>
      {state.error && <p className="text-sm font-medium text-red">{state.error}</p>}
      <div className="flex items-center gap-3">
        <Button variant="ink" size="sm" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
        {state.ok && !dirty && !pending && <span className="text-xs font-medium text-green">Saved</span>}
      </div>
    </form>
  );
}
