"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyLink({ path }: { path: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(new URL(path, window.location.origin).toString());
        setDone(true);
        setTimeout(() => setDone(false), 1800);
      }}
      className="btn h-8 bg-panel px-3 text-[13px]"
    >
      {done ? <Check className="size-3.5 text-green" /> : <Copy className="size-3.5" />} {done ? "Copied" : "Copy link"}
    </button>
  );
}
