import { daysBetween, type Analysis } from "@/lib/analysis";

export const DOC_STATUSES = ["open", "paid", "disputed", "done"] as const;
export type DocStatus = (typeof DOC_STATUSES)[number];

/** What a saved document needs, worked out from its findings and what the person marked. */
export type Progress = "scam" | "overdue" | "soon" | "action" | "clear" | "paid" | "disputed" | "done";

export interface DocSummary {
  progress: Progress;
  /** The largest amount asked for, if any. */
  due?: { amount: number; currency: string };
  /** The next date on or after today. */
  next?: { date: string; label: string; days: number };
  /** The most recent important date that has passed, within the last 90 days. */
  missed?: { date: string; label: string; days: number };
  high: number;
  /** Paid, done and likely scams ask nothing more of the person. */
  finished: boolean;
}

const clean = (label: string) => label.replace(/ \(.*\)$/, "");

export function summarizeDoc(a: Analysis, status: DocStatus | undefined, today: string): DocSummary {
  const dues = a.money.filter((m) => m.kind === "due" && m.currency !== "%");
  const top = dues.length ? dues.reduce((x, y) => (y.amount > x.amount ? y : x)) : undefined;
  const sorted = [...a.deadlines].sort((x, y) => x.date.localeCompare(y.date));
  const n = sorted.find((d) => d.date >= today);
  const m = [...sorted].reverse().find((d) => d.date < today && d.severity === "high" && daysBetween(d.date, today) <= 90);
  const high = a.risks.filter((r) => r.severity === "high").length;
  const next = n ? { date: n.date, label: clean(n.label), days: daysBetween(today, n.date) } : undefined;
  const missed = m ? { date: m.date, label: clean(m.label), days: daysBetween(m.date, today) } : undefined;

  let progress: Progress;
  if (status === "paid" || status === "done" || status === "disputed") progress = status;
  else if (a.scam.verdict === "likely_scam") progress = "scam";
  else if (missed) progress = "overdue";
  else if (next && next.days <= 14) progress = "soon";
  else if (high > 0 || a.actions.some((x) => x.priority === "high")) progress = "action";
  else progress = "clear";

  return {
    progress,
    due: top && { amount: top.amount, currency: top.currency },
    next,
    missed,
    high,
    finished: progress === "paid" || progress === "done" || progress === "scam",
  };
}

/** Money still asked for, summed per currency, and how many documents ask for it. Paid, done and scam documents do not count. */
export function totalAsked(docs: DocSummary[]): { totals: [currency: string, amount: number][]; docs: number } {
  const totals = new Map<string, number>();
  let count = 0;
  for (const d of docs) {
    if (!d.due || d.finished) continue;
    count++;
    totals.set(d.due.currency, (totals.get(d.due.currency) ?? 0) + d.due.amount);
  }
  return { totals: [...totals], docs: count };
}

/** localStorage key prefix for the ticked to-do items of one report. */
export const DONE_PREFIX = "plainly.done.";
