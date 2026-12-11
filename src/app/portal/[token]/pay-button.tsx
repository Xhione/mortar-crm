"use client";

import { useState, useTransition } from "react";
import { payInvoice } from "@/app/portal/actions";

export function PayButton({ token, invoiceId }: { token: string; invoiceId: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <span className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            try {
              await payInvoice(token, invoiceId);
            } catch (e) {
              if (e && typeof e === "object" && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")) throw e;
              setError(e instanceof Error ? e.message : "Could not start the payment");
            }
          })
        }
        className="btn h-11 bg-ink px-5 text-white"
      >
        {pending ? "Opening…" : "Pay now"}
      </button>
      {error && <span className="text-xs text-red">{error}</span>}
    </span>
  );
}
