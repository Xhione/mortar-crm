"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { GripVertical, Plus, Search, Sparkles, Trash2, X } from "lucide-react";
import { draftLines, saveQuote, sendQuote, type QuoteInput } from "../actions";
import { Button, Field, inputClass, Label } from "@/components/ui";
import { KIND_LABEL, lineCents, money, parseCents, parseQty, qtyText, quoteTotals, depositCents, type Kind } from "@/lib/money";

type BookItem = { id: string; name: string; kind: Kind; unit: string; unitCents: number; trade: string };
type Row = { key: string; kind: Kind; description: string; unit: string; qty: string; price: string };

let seq = 0;
const key = () => `r${++seq}`;
const toRow = (l: { kind: Kind; description: string; unit: string; qty: number; unitCents: number }): Row => ({
  key: key(),
  kind: l.kind,
  description: l.description,
  unit: l.unit,
  qty: qtyText(l.qty),
  price: (l.unitCents / 100).toFixed(2),
});

export function QuoteEditor({
  quoteId,
  jobDescription,
  initial,
  book,
  questions: initialQuestions,
}: {
  quoteId: string;
  jobDescription: string;
  initial: Omit<QuoteInput, "items"> & { items: { kind: Kind; description: string; unit: string; qty: number; unitCents: number }[] };
  book: BookItem[];
  questions: string[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(() => initial.items.map(toRow));
  const [notes, setNotes] = useState(initial.notes);
  const [tax, setTax] = useState((initial.taxBp / 100).toFixed(2));
  const [deposit, setDeposit] = useState(String(initial.depositPct));
  const [validUntil, setValidUntil] = useState(initial.validUntil);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [saving, startSave] = useTransition();

  const [aiText, setAiText] = useState(jobDescription);
  const [aiOpen, setAiOpen] = useState(false);
  const [drafting, startDraft] = useTransition();
  const [notesFromAi, setNotesFromAi] = useState<{ assumptions: string[]; questions: string[]; source: string } | null>(initialQuestions.length ? { assumptions: [], questions: initialQuestions, source: "ai" } : null);

  const [search, setSearch] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [dragKey, setDragKey] = useState<string | null>(null);

  const parsed = rows.map((r) => ({ kind: r.kind, description: r.description.trim(), unit: r.unit.trim() || "each", qty: parseQty(r.qty) ?? 0, unitCents: parseCents(r.price) ?? 0 }));
  const taxBp = Math.round((Number(tax.replace(",", ".")) || 0) * 100);
  const depositPct = Math.min(100, Math.max(0, Math.round(Number(deposit) || 0)));
  const totals = quoteTotals(parsed, taxBp);

  const update = (k: string, patch: Partial<Row>) => {
    setRows((rs) => rs.map((r) => (r.key === k ? { ...r, ...patch } : r)));
    setDirty(true);
    setMessage(null);
  };
  const remove = (k: string) => {
    setRows((rs) => rs.filter((r) => r.key !== k));
    setDirty(true);
  };
  const addRow = (r: Omit<Row, "key">) => {
    setRows((rs) => [...rs, { ...r, key: key() }]);
    setDirty(true);
  };

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return book.filter((b) => !q || `${b.name} ${b.trade}`.toLowerCase().includes(q)).slice(0, 12);
  }, [book, search]);

  const payload = (): QuoteInput => ({ items: parsed, notes, taxBp, depositPct, validUntil });
  const problems = parsed.flatMap((l, i) => (!l.description ? [`Line ${i + 1} needs a description`] : l.qty <= 0 ? [`Line ${i + 1}: check the quantity`] : parseCents(rows[i].price) === null ? [`Line ${i + 1}: check the price`] : []));

  const save = (then?: () => Promise<unknown>) =>
    startSave(async () => {
      if (problems.length) return setMessage({ tone: "error", text: problems[0] });
      const res = await saveQuote(quoteId, payload());
      if (res.error) return setMessage({ tone: "error", text: res.error });
      setDirty(false);
      if (then) {
        try {
          await then();
        } catch (e) {
          return setMessage({ tone: "error", text: e instanceof Error ? e.message : "Could not send" });
        }
      } else setMessage({ tone: "ok", text: "Saved" });
      router.refresh();
    });

  const runDraft = (mode: "replace" | "add") =>
    startDraft(async () => {
      const res = await draftLines(quoteId, aiText);
      if (!res.ok) return setMessage({ tone: "error", text: res.error });
      const fresh = res.lines.map(toRow);
      setRows((rs) => (mode === "replace" ? fresh : [...rs, ...fresh]));
      setNotesFromAi({ assumptions: res.assumptions, questions: res.questions, source: res.source });
      setAiOpen(false);
      setDirty(true);
      setMessage(null);
    });

  const groups: Kind[] = ["LABOR", "MATERIAL", "OTHER"];

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
      <div className="min-w-0 space-y-4">
        {/* AI draft */}
        <div className="border-[1.5px] border-ink bg-panel shadow-[3px_3px_0_var(--color-ink)]">
          <button type="button" onClick={() => setAiOpen((o) => !o)} className="flex w-full items-center gap-3 px-4 py-3 text-left" aria-expanded={aiOpen}>
            <span className="grid size-8 place-items-center bg-orange text-white">
              <Sparkles className="size-4" />
            </span>
            <span className="flex-1">
              <span className="block text-sm font-semibold">Draft lines from a description</span>
              <span className="block text-xs text-ink-soft">AI picks items from your price book and sets quantities. Prices always come from the book.</span>
            </span>
            <span className="text-xs font-medium text-ink-soft">{aiOpen ? "Close" : "Open"}</span>
          </button>
          {aiOpen && (
            <div className="border-t border-line p-4">
              <textarea value={aiText} onChange={(e) => setAiText(e.target.value)} rows={4} maxLength={2000} className={inputClass} aria-label="Job description for the AI draft" />
              <div className="mt-3 flex flex-wrap gap-2">
                <Button type="button" size="sm" onClick={() => runDraft("replace")} disabled={drafting}>
                  {drafting ? "Reading the scope…" : rows.length ? "Replace all lines" : "Draft lines"}
                </Button>
                {rows.length > 0 && (
                  <Button type="button" size="sm" variant="paper" onClick={() => runDraft("add")} disabled={drafting}>
                    Add to current lines
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>

        {notesFromAi && (notesFromAi.assumptions.length > 0 || notesFromAi.questions.length > 0) && (
          <div className="relative border border-line bg-orange-soft p-4 text-sm">
            <button type="button" onClick={() => setNotesFromAi(null)} className="absolute top-3 right-3 text-ink-faint hover:text-ink" aria-label="Hide">
              <X className="size-4" />
            </button>
            <Label>{notesFromAi.source === "ai" ? "From the AI draft" : "From the quick estimate"}</Label>
            {notesFromAi.assumptions.length > 0 && (
              <ul className="mt-2 list-disc space-y-0.5 pl-5">
                {notesFromAi.assumptions.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            )}
            {notesFromAi.questions.length > 0 && (
              <>
                <p className="mt-3 font-semibold">Ask on the site visit</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-5">
                  {notesFromAi.questions.map((q) => (
                    <li key={q}>{q}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}

        {/* Lines */}
        <div className="border border-line bg-panel">
          <div className="hidden grid-cols-[20px_1fr_84px_76px_96px_96px_32px] gap-2 border-b border-line px-3 py-2 md:grid">
            {["", "Item", "Qty", "Unit", "Unit price", "Amount", ""].map((h, i) => (
              <Label key={i} className={i >= 4 ? "text-right" : ""}>
                {h}
              </Label>
            ))}
          </div>
          {groups.map((g) => {
            const list = rows.filter((r) => r.kind === g);
            if (!list.length) return null;
            const sub = g === "LABOR" ? totals.labor : g === "MATERIAL" ? totals.materials : totals.other;
            return (
              <div key={g}>
                <div className="flex items-center justify-between bg-paper px-3 py-1.5">
                  <span className="text-xs font-semibold">{KIND_LABEL[g]}</span>
                  <span className="tabular font-mono text-xs text-ink-soft">{money(sub)}</span>
                </div>
                <ul>
                  {list.map((r) => {
                    const p = parsed[rows.indexOf(r)];
                    return (
                      <li
                        key={r.key}
                        onDragOver={(e) => {
                          if (!dragKey || dragKey === r.key) return;
                          e.preventDefault();
                          setRows((rs) => {
                            const from = rs.findIndex((x) => x.key === dragKey);
                            const to = rs.findIndex((x) => x.key === r.key);
                            if (from < 0 || to < 0 || rs[from].kind !== rs[to].kind) return rs;
                            const next = [...rs];
                            next.splice(to, 0, next.splice(from, 1)[0]);
                            return next;
                          });
                          setDirty(true);
                        }}
                        className={`grid grid-cols-[20px_1fr_32px] items-center gap-2 border-t border-line px-3 py-2 md:grid-cols-[20px_1fr_84px_76px_96px_96px_32px] ${dragKey === r.key ? "bg-orange-soft" : ""}`}
                      >
                        <span draggable onDragStart={() => setDragKey(r.key)} onDragEnd={() => setDragKey(null)} className="cursor-grab text-ink-faint hover:text-ink" aria-hidden>
                          <GripVertical className="size-4" />
                        </span>
                        <input value={r.description} onChange={(e) => update(r.key, { description: e.target.value })} aria-label="Item" className="min-w-0 border border-transparent bg-transparent px-1.5 py-1 text-sm hover:border-line focus:border-ink focus:outline-none" />
                        <button type="button" onClick={() => remove(r.key)} className="grid size-8 place-items-center text-ink-faint hover:text-red md:order-last" aria-label={`Remove ${r.description}`}>
                          <Trash2 className="size-4" />
                        </button>
                        <div className="col-span-3 grid grid-cols-4 gap-2 pl-7 md:contents">
                          <input value={r.qty} onChange={(e) => update(r.key, { qty: e.target.value })} inputMode="decimal" aria-label="Quantity" className={`tabular border px-1.5 py-1 text-right text-sm focus:border-ink focus:outline-none ${p.qty > 0 ? "border-line" : "border-red"}`} />
                          <input value={r.unit} onChange={(e) => update(r.key, { unit: e.target.value })} aria-label="Unit" className="border border-line px-1.5 py-1 text-sm focus:border-ink focus:outline-none" />
                          <input value={r.price} onChange={(e) => update(r.key, { price: e.target.value })} inputMode="decimal" aria-label="Unit price" className={`tabular border px-1.5 py-1 text-right text-sm focus:border-ink focus:outline-none ${parseCents(r.price) !== null ? "border-line" : "border-red"}`} />
                          <span className="tabular self-center text-right text-sm font-medium">{money(lineCents(p))}</span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
          {!rows.length && <p className="px-4 py-10 text-center text-sm text-ink-soft">No lines yet. Draft them from the description, or add items from the price book.</p>}

          {/* Add from price book */}
          <div className="relative border-t border-line p-3">
            <div className="flex flex-wrap gap-2">
              <div className="relative min-w-56 flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink-faint" />
                <input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPickerOpen(true);
                  }}
                  onFocus={() => setPickerOpen(true)}
                  onBlur={() => setTimeout(() => setPickerOpen(false), 150)}
                  placeholder="Add from price book: tile, plumber, deck…"
                  className={`${inputClass} pl-8`}
                  aria-label="Search the price book"
                />
              </div>
              <Button type="button" variant="paper" size="md" onClick={() => addRow({ kind: "OTHER", description: "", unit: "each", qty: "1", price: "0.00" })}>
                <Plus className="size-4" /> Custom line
              </Button>
            </div>
            {pickerOpen && matches.length > 0 && (
              <ul className="absolute right-3 left-3 z-20 mt-1 max-h-72 overflow-auto border-[1.5px] border-ink bg-panel shadow-[3px_3px_0_var(--color-ink)]">
                {matches.map((b) => (
                  <li key={b.id}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        addRow({ kind: b.kind, description: b.name, unit: b.unit, qty: "1", price: (b.unitCents / 100).toFixed(2) });
                        setSearch("");
                        setPickerOpen(false);
                      }}
                      className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-orange-soft"
                    >
                      <span>
                        {b.name} <span className="text-xs text-ink-faint">· {b.trade}</span>
                      </span>
                      <span className="tabular font-mono text-xs text-ink-soft">
                        {money(b.unitCents)} / {b.unit}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <Field label="Notes on the quote" hint="Shown to the client: what is included, what is not, how hidden damage is handled.">
          <textarea
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value);
              setDirty(true);
            }}
            rows={6}
            maxLength={1500}
            className={inputClass}
          />
        </Field>
      </div>

      {/* Totals and actions */}
      <aside className="space-y-4 xl:sticky xl:top-6 xl:self-start">
        <div className="border-[1.5px] border-ink bg-panel">
          <dl className="space-y-2 p-5 text-sm">
            <Row label="Labor" value={money(totals.labor)} />
            <Row label="Materials" value={money(totals.materials)} />
            <Row label="Other" value={money(totals.other)} />
            <div className="border-t border-line pt-2">
              <Row label="Subtotal" value={money(totals.subtotal)} />
            </div>
            <Row label={`Sales tax on materials`} value={money(totals.tax)} />
          </dl>
          <div className="flex items-baseline justify-between border-t-[1.5px] border-ink bg-ink px-5 py-4 text-white">
            <span className="text-sm">Total</span>
            <span className="tabular text-[28px] font-semibold tracking-[-0.03em]">{money(totals.total)}</span>
          </div>
          <p className="px-5 py-2.5 text-xs text-ink-soft">
            Deposit on signing: <b className="text-ink">{money(depositCents(totals.total, depositPct))}</b>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Tax rate, %">
            <input
              value={tax}
              onChange={(e) => {
                setTax(e.target.value);
                setDirty(true);
              }}
              inputMode="decimal"
              className={inputClass}
            />
          </Field>
          <Field label="Deposit, %">
            <input
              value={deposit}
              onChange={(e) => {
                setDeposit(e.target.value);
                setDirty(true);
              }}
              inputMode="numeric"
              className={inputClass}
            />
          </Field>
          <Field label="Valid until" className="col-span-2">
            <input
              type="date"
              value={validUntil}
              onChange={(e) => {
                setValidUntil(e.target.value);
                setDirty(true);
              }}
              className={inputClass}
            />
          </Field>
        </div>

        {message && <p className={`text-sm font-medium ${message.tone === "ok" ? "text-green" : "text-red"}`}>{message.text}</p>}
        <div className="grid gap-2">
          <Button type="button" variant="orange" size="lg" disabled={saving || !rows.length} onClick={() => save(() => sendQuote(quoteId))}>
            {saving ? "Saving…" : "Save and send to client"}
          </Button>
          <Button type="button" variant="paper" disabled={saving || !dirty} onClick={() => save()}>
            {dirty ? "Save draft" : "All changes saved"}
          </Button>
        </div>
        <p className="text-xs text-ink-faint">Sending puts the quote in the client&apos;s portal, where they read it, sign with their name and pay the deposit.</p>
      </aside>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="tabular font-medium">{value}</dd>
    </div>
  );
}
