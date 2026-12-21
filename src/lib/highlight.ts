import type { Analysis, Evidence } from "@/lib/analysis/types";

export interface HighlightRange {
  start: number;
  end: number;
  tone: "risk" | "date" | "money" | "scam";
}

export const overlaps = (e: Evidence | null, r: { start: number; end: number }) =>
  Boolean(e && e.start !== undefined && e.start < r.end && (e.end ?? 0) > r.start);

/**
 * The parts of the document to mark, in order and without overlaps. Only
 * amounts due are marked by default, so the evidence being looked at is added
 * when no finding covers it, for example an ordinary charge.
 */
export function highlightRanges(a: Analysis, active: Evidence | null): HighlightRange[] {
  const out: HighlightRange[] = [];
  const push = (e: Evidence, tone: HighlightRange["tone"]) => {
    if (e.start === undefined || e.end === undefined || e.end <= e.start) return;
    out.push({ start: e.start, end: e.end, tone });
  };
  a.risks.forEach((r) => push(r.evidence, "risk"));
  a.scam.signals.forEach((s) => push(s.evidence, "scam"));
  a.deadlines.forEach((d) => push(d.evidence, "date"));
  a.money.filter((m) => m.kind === "due").forEach((m) => push(m.evidence, "money"));
  // Keep the first range that claims a span.
  out.sort((x, y) => x.start - y.start);
  const merged: HighlightRange[] = [];
  for (const r of out) {
    const prev = merged[merged.length - 1];
    if (prev && r.start < prev.end) continue;
    merged.push(r);
  }
  if (active?.start !== undefined && active.end !== undefined && active.end > active.start && !merged.some((r) => overlaps(active, r))) {
    merged.push({ start: active.start, end: active.end, tone: "money" });
    merged.sort((x, y) => x.start - y.start);
  }
  return merged;
}
