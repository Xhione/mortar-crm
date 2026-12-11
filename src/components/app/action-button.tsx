"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui";

/** Runs a bound server action, shows "working" and any error. Optional confirm text. */
export function ActionButton({
  action,
  children,
  pendingText,
  confirm,
  variant = "paper",
  size = "sm",
  className,
}: {
  action: () => Promise<unknown>;
  children: React.ReactNode;
  pendingText?: string;
  confirm?: string;
  variant?: "orange" | "ink" | "paper";
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <Button
        type="button"
        variant={variant}
        size={size}
        className={className}
        disabled={pending}
        onClick={() => {
          if (confirm && !window.confirm(confirm)) return;
          setError("");
          start(async () => {
            try {
              await action();
            } catch (e) {
              // redirect() inside an action is not an error
              if (e && typeof e === "object" && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")) throw e;
              setError(e instanceof Error ? e.message : "Something went wrong");
            }
          });
        }}
      >
        {pending ? (pendingText ?? "Working…") : children}
      </Button>
      {error && <span className="text-xs font-medium text-red">{error}</span>}
    </span>
  );
}
