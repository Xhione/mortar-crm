"use client";

import { useActionState, useEffect, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { deletePriceItem, savePriceItem, type PriceState } from "./actions";
import { Button, inputClass } from "@/components/ui";
import { KIND_LABEL, money, type Kind } from "@/lib/money";

export type PriceItemView = { id: string; name: string; trade: string; kind: Kind; unit: string; unitCents: number; keywords: string[] };

export function PriceRow({ item, canEdit }: { item: PriceItemView; canEdit: boolean }) {
  const [editing, setEditing] = useState(false);
  if (editing) return <PriceForm item={item} trades={[]} onDone={() => setEditing(false)} />;
  return (
    <li className="group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-2.5 sm:grid-cols-[1fr_110px_120px_auto]">
      <span className="min-w-0">
        <span className="block text-sm font-medium">{item.name}</span>
        <span className="block truncate text-[11px] text-ink-faint">matches: {item.keywords.join(", ") || "—"}</span>
      </span>
      <span className="hidden text-xs text-ink-soft sm:block">{KIND_LABEL[item.kind]}</span>
      <span className="tabular text-right text-sm font-semibold">
        {money(item.unitCents)} <span className="font-normal text-ink-faint">/ {item.unit}</span>
      </span>
      {canEdit ? (
        <span className="col-span-2 flex justify-end gap-1 sm:col-span-1">
          <button onClick={() => setEditing(true)} className="grid size-8 place-items-center text-ink-faint hover:text-ink" aria-label={`Edit ${item.name}`}>
            <Pencil className="size-3.5" />
          </button>
          <button
            onClick={async () => {
              if (window.confirm(`Delete “${item.name}” from the price book? Existing quotes keep their lines.`)) await deletePriceItem(item.id);
            }}
            className="grid size-8 place-items-center text-ink-faint hover:text-red"
            aria-label={`Delete ${item.name}`}
          >
            <Trash2 className="size-3.5" />
          </button>
        </span>
      ) : (
        <span className="hidden sm:block" />
      )}
    </li>
  );
}

export function PriceForm({ item, trades, onDone }: { item?: PriceItemView; trades: string[]; onDone?: () => void }) {
  const [state, action, pending] = useActionState<PriceState, FormData>(savePriceItem.bind(null, item?.id ?? null), {});
  useEffect(() => {
    if (state.ok) onDone?.();
  }, [state, onDone]);
  return (
    <li className="list-none bg-orange-soft px-5 py-4">
      <form action={action} className="grid gap-3 sm:grid-cols-6">
        <input name="name" defaultValue={item?.name} placeholder="Item name" required className={`${inputClass} sm:col-span-3`} aria-label="Item name" />
        <input name="trade" defaultValue={item?.trade} list="trades" placeholder="Trade" required className={`${inputClass} sm:col-span-1`} aria-label="Trade" />
        <datalist id="trades">
          {trades.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
        <select name="kind" defaultValue={item?.kind ?? "LABOR"} className={`${inputClass} sm:col-span-2`} aria-label="Kind">
          <option value="LABOR">Labor</option>
          <option value="MATERIAL">Materials (taxed)</option>
          <option value="OTHER">Other</option>
        </select>
        <input name="price" defaultValue={item ? (item.unitCents / 100).toFixed(2) : ""} placeholder="Price, $" inputMode="decimal" required className={`${inputClass} tabular sm:col-span-1`} aria-label="Price" />
        <input name="unit" defaultValue={item?.unit ?? "each"} placeholder="Unit" required className={`${inputClass} sm:col-span-1`} aria-label="Unit" />
        <input name="keywords" defaultValue={item?.keywords.join(", ")} placeholder="Words that match it in a job description, comma separated" className={`${inputClass} sm:col-span-4`} aria-label="Keywords" />
        {state.error && <p className="text-sm font-medium text-red sm:col-span-6">{state.error}</p>}
        <div className="flex gap-2 sm:col-span-6">
          <Button size="sm" variant="ink" disabled={pending}>
            {pending ? "Saving…" : item ? "Save item" : "Add item"}
          </Button>
          {onDone && (
            <button type="button" onClick={onDone} className="px-2 text-xs text-ink-soft hover:text-ink">
              Cancel
            </button>
          )}
        </div>
      </form>
    </li>
  );
}

export function AddPrice({ trades }: { trades: string[] }) {
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <Button size="md" onClick={() => setOpen(true)}>
        + Add item
      </Button>
    );
  return (
    <ul className="mt-4 w-full border border-line">
      <PriceForm trades={trades} onDone={() => setOpen(false)} />
    </ul>
  );
}
