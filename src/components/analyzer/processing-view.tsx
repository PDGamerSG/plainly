"use client";

import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { IngestProgress } from "@/lib/client/ingest";
import { useT, type MsgKey } from "@/lib/i18n";

export interface Step {
  id: string;
  label: string;
  status: "pending" | "active" | "done";
}

const STEP_KEYS: Record<string, MsgKey> = { read: "proc.read", mask: "proc.mask", analyze: "proc.analyze" };

export function ProcessingView({ steps, ingest }: { steps: Step[]; ingest?: IngestProgress }) {
  const t = useT();
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-24" role="status" aria-live="polite">
      <p className="font-serif text-3xl tracking-tight">{t("proc.title")}</p>
      <ol className="mt-8 space-y-4">
        {steps.map((s) => (
          <li key={s.id} className="flex items-start gap-3">
            <span
              className={cn(
                "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border text-xs",
                s.status === "done" && "border-primary bg-primary text-primary-foreground",
                s.status === "active" && "border-primary text-primary",
                s.status === "pending" && "border-border text-muted-foreground",
              )}
            >
              {s.status === "done" ? <Check className="size-3.5" /> : s.status === "active" ? <Loader2 className="size-3.5 animate-spin" /> : null}
            </span>
            <div className="flex-1">
              <p className={cn(s.status === "pending" && "text-muted-foreground")}>{STEP_KEYS[s.id] ? t(STEP_KEYS[s.id]) : s.label}</p>
              {s.id === "read" && s.status === "active" && ingest && (
                <div className="mt-2">
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full bg-primary transition-[width] duration-300" style={{ width: `${Math.round(ingest.progress * 100)}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{ingest.message}</p>
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
