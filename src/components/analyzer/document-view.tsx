"use client";

import { useEffect, useMemo, useRef } from "react";
import { EyeOff, X } from "lucide-react";
import type { Evidence } from "@/lib/analysis";
import type { AnalysisSession } from "./workspace";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n";
import { ExplainSelection } from "./explain-selection";

interface Range {
  start: number;
  end: number;
  tone: "risk" | "date" | "money" | "scam";
}

/** The masked document with every finding highlighted where it came from. */
export function DocumentView({
  session,
  active,
  onClear,
}: {
  session: AnalysisSession;
  active: Evidence | null;
  onClear: () => void;
}) {
  const { analysis, text } = session;
  const t = useT();
  const activeRef = useRef<HTMLElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const ranges = useMemo(() => {
    const out: Range[] = [];
    const push = (e: Evidence, tone: Range["tone"]) => {
      if (e.start === undefined || e.end === undefined) return;
      out.push({ start: e.start, end: e.end, tone });
    };
    analysis.risks.forEach((r) => push(r.evidence, "risk"));
    analysis.scam.signals.forEach((s) => push(s.evidence, "scam"));
    analysis.deadlines.forEach((d) => push(d.evidence, "date"));
    analysis.money.filter((m) => m.kind === "due").forEach((m) => push(m.evidence, "money"));
    // Merge: keep the first range that claims a span.
    out.sort((a, b) => a.start - b.start);
    const merged: Range[] = [];
    for (const r of out) {
      const prev = merged[merged.length - 1];
      if (prev && r.start < prev.end) continue;
      merged.push(r);
    }
    return merged;
  }, [analysis]);

  const pieces = useMemo(() => {
    const parts: { text: string; range?: Range }[] = [];
    let i = 0;
    for (const r of ranges) {
      if (r.start > i) parts.push({ text: text.slice(i, r.start) });
      parts.push({ text: text.slice(r.start, r.end), range: r });
      i = r.end;
    }
    if (i < text.length) parts.push({ text: text.slice(i) });
    return parts;
  }, [ranges, text]);

  useEffect(() => {
    if (active && activeRef.current) activeRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [active]);

  const isActive = (r?: Range) => Boolean(active && r && active.start !== undefined && active.start < r.end && (active.end ?? 0) > r.start);

  // Show masked tokens as pills.
  const renderText = (t: string) =>
    t.split(/(\[(?:NAME|PHONE|SSN|PAN|ADDRESS|email|CARD[^\]]*|ID[^\]]*|IBAN[^\]]*|AADHAAR[^\]]*)\])/g).map((p, k) =>
      /^\[(?:NAME|PHONE|SSN|PAN|ADDRESS|email|CARD|ID|IBAN|AADHAAR)/.test(p) ? (
        <span key={k} className="rounded bg-foreground/85 px-1 py-px font-sans text-[11px] text-background" title="Masked on your device">
          {p.slice(1, -1)}
        </span>
      ) : (
        <span key={k}>{p}</span>
      ),
    );

  return (
    <aside className="h-[70vh] print:hidden xl:sticky xl:top-20 xl:h-[calc(100dvh-6rem)]" aria-label="Your document, with findings highlighted">
      <div className="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{session.fileName ?? "Pasted text"}</p>
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <EyeOff className="size-3" aria-hidden /> {analysis.stats.redactions} {t("doc.masked")} · {analysis.stats.words.toLocaleString()} {t("doc.words")}
            </p>
          </div>
          {active && (
            <button onClick={onClear} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted">
              <X className="size-3" /> Clear highlight
            </button>
          )}
        </div>
        <div className="flex gap-3 border-b border-border px-4 py-2 text-[11px] text-muted-foreground">
          <Legend className="bg-risk-high/20" label={t("doc.risk")} />
          <Legend className="bg-highlight/70" label={t("doc.date")} />
          <Legend className="bg-primary/15" label={t("doc.due")} />
          <Legend className="bg-risk-medium/25" label={t("doc.scam")} />
        </div>
        <div ref={scrollRef} className="paper relative flex-1 overflow-auto px-5 py-4">
          <pre className="font-mono text-[12.5px] leading-[28px] whitespace-pre-wrap break-words">
            {pieces.map((p, i) =>
              p.range ? (
                <mark
                  key={i}
                  ref={isActive(p.range) ? (el) => { activeRef.current = el; } : undefined}
                  className={cn(
                    "rounded-sm px-0.5 text-foreground transition-shadow",
                    p.range.tone === "risk" && "bg-risk-high/20",
                    p.range.tone === "date" && "bg-highlight/70",
                    p.range.tone === "money" && "bg-primary/15",
                    p.range.tone === "scam" && "bg-risk-medium/25",
                    isActive(p.range) && "ring-2 ring-foreground/70",
                  )}
                >
                  {renderText(p.text)}
                </mark>
              ) : (
                <span key={i}>{renderText(p.text)}</span>
              ),
            )}
          </pre>
          <ExplainSelection container={scrollRef} text={text} language={session.options.language} />
        </div>
      </div>
    </aside>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className={cn("size-2.5 rounded-sm", className)} /> {label}
    </span>
  );
}
