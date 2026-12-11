import type { Metadata } from "next";
import { requireViewer, STAFF } from "@/auth";
import { Card, CardHead, PageHeader } from "@/components/ui";
import { db } from "@/lib/db";
import { managesPriceBook } from "@/lib/stages";
import { AddPrice, PriceRow } from "./price-row";
import { plural } from "@/lib/plural";

export const metadata: Metadata = { title: "Price book" };

export default async function PriceBookPage() {
  const viewer = await requireViewer(STAFF);
  const canEdit = managesPriceBook(viewer.role);
  const items = await db.priceItem.findMany({ orderBy: [{ trade: "asc" }, { kind: "asc" }, { name: "asc" }] });
  const trades = [...new Set(items.map((i) => i.trade))];
  return (
    <>
      <PageHeader kicker={`${plural(items.length, "item")} · ${plural(trades.length, "trade")}`} title="Price book" />
      <div className="-mt-3 mb-6 flex flex-wrap items-start justify-between gap-4">
        <p className="max-w-xl text-sm text-ink-soft">
          Your own prices. Quote drafts only ever use items from this list, and the keywords tell the draft which item a job description is asking for.
          {!canEdit && " Only the owner can change prices."}
        </p>
        {canEdit && <AddPrice trades={trades} />}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {trades.map((t) => (
          <Card key={t}>
            <CardHead title={t} hint={plural(items.filter((i) => i.trade === t).length, "item")} />
            <ul className="divide-y divide-line">
              {items
                .filter((i) => i.trade === t)
                .map((i) => (
                  <PriceRow key={i.id} item={i} canEdit={canEdit} />
                ))}
            </ul>
          </Card>
        ))}
      </div>
    </>
  );
}
