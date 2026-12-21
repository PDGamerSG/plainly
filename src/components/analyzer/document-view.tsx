"use client";

import { useEffect, useMemo, useRef } from "react";
import { ArrowUp, EyeOff, X } from "lucide-react";
import type { Evidence } from "@/lib/analysis";
import type { AnalysisSession } from "./workspace";
import { cn } from "@/lib/utils";
import { highlightRanges, overlaps, type HighlightRange } from "@/lib/highlight";
import { useT } from "@/lib/i18n";
import { ExplainSelection } from "./explain-selection";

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
  /** Where the reader was in the report before a quote brought them here. */
  const cameFrom = useRef<number | null>(null);

  const ranges = useMemo(() => highlightRanges(analysis, active), [analysis, active]);
  const shown = ranges.some((r) => overlaps(active, r));

  const pieces = useMemo(() => {
    const parts: { text: string; range?: HighlightRange }[] = [];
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
    if (!active || !activeRef.current) return;
    cameFrom.current = window.scrollY;
    activeRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [active]);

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
          {shown && (
            <button
              type="button"
              onClick={() => {
                onClear();
                window.scrollTo({ top: cameFrom.current ?? 0, behavior: "smooth" });
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-muted xl:hidden"
            >
              <ArrowUp className="size-3" aria-hidden /> {t("doc.back")}
            </button>
          )}
          {shown && (
            <button type="button" onClick={onClear} className="hidden items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted xl:inline-flex">
              <X className="size-3" /> {t("doc.clear")}
            </button>
          )}
        </div>
        <div className="flex gap-3 border-b border-border px-4 py-2 text-[11px] text-muted-foreground">
          <Legend className="bg-risk-high/20" label={t("doc.risk")} />
          <Legend className="bg-highlight/70" label={t("doc.date")} />
          <Legend className="bg-brand/15" label={t("doc.due")} />
          <Legend className="bg-risk-medium/25" label={t("doc.scam")} />
        </div>
        <div ref={scrollRef} tabIndex={0} role="region" aria-label={session.fileName ?? "Document text"} className="paper relative flex-1 overflow-auto px-5 py-4">
          <pre className="font-mono text-[12.5px] leading-[28px] whitespace-pre-wrap break-words">
            {pieces.map((p, i) =>
              p.range ? (
                <mark
                  key={i}
                  ref={overlaps(active, p.range) ? (el) => { activeRef.current = el; } : undefined}
                  className={cn(
                    "rounded-sm px-0.5 text-foreground transition-shadow",
                    p.range.tone === "risk" && "bg-risk-high/20",
                    p.range.tone === "date" && "bg-highlight/70",
                    p.range.tone === "money" && "bg-brand/15",
                    p.range.tone === "scam" && "bg-risk-medium/25",
                    overlaps(active, p.range) && "ring-2 ring-foreground/70",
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
