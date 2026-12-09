"use client";

import { cn } from "@/lib/utils";
import type { ScamAssessment } from "@/lib/analysis";
import { useT, type MsgKey } from "@/lib/i18n";

const COPY: Record<ScamAssessment["verdict"], { label: MsgKey; body: MsgKey; tone: string }> = {
  likely_safe: { label: "scam.safe", body: "scam.safeBody", tone: "text-safe" },
  be_careful: { label: "scam.careful", body: "scam.carefulBody", tone: "text-risk-medium" },
  likely_scam: { label: "scam.likely", body: "scam.likelyBody", tone: "text-risk-high" },
};

export function ScamMeter({ score, verdict }: { score: number; verdict: ScamAssessment["verdict"] }) {
  const t = useT();
  const c = COPY[verdict];
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className={cn("font-display text-2xl", c.tone)}>{t(c.label)}</p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground text-pretty">{t(c.body)}</p>
        </div>
        <p className="font-mono text-3xl tabular-nums">
          {score}
          <span className="text-sm text-muted-foreground">/100</span>
        </p>
      </div>
      <div
        className="relative mt-4 h-2 rounded-full bg-gradient-to-r from-safe via-risk-medium to-risk-high"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={score}
        aria-label="Scam risk score"
      >
        <span
          className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-foreground shadow"
          style={{ left: `${Math.max(2, Math.min(98, score))}%` }}
        />
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-muted-foreground">
        <span>{t("scam.normal")}</span>
        <span>{t("scam.classic")}</span>
      </div>
    </div>
  );
}
