"use client";

import { useMemo } from "react";
import { BookOpenCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { daysBetween, formatMoney, todayIso, type Analysis } from "@/lib/analysis";
import { formatDate } from "@/lib/analysis/extract";
import { gradeLabel, readability } from "@/lib/readability";
import { useUiLang } from "@/lib/i18n";

const V = {
  en: {
    read: (o: number, ol: string, s: number, sl: string) => `The original reads at grade ${o} (${ol}). This summary reads at grade ${s} (${sl}).`,
    readOnly: (o: number, ol: string) => `The original reads at grade ${o} (${ol}).`,
    long: (p: number) => `${p}% of its sentences are over 25 words.`,
    original: "Original", summary: "Summary",
    today: "Today",
    days: (d: number) => (d === 0 ? "today" : `${d}d`),
    charges: "Charges", fees: "Fees", credits: "Credits and payments", due: "Due now",
  },
  hi: {
    read: (o: number, ol: string, s: number, sl: string) => `मूल दस्तावेज़ ग्रेड ${o} (${ol}) का है। यह सारांश ग्रेड ${s} (${sl}) का है।`,
    readOnly: (o: number, ol: string) => `मूल दस्तावेज़ ग्रेड ${o} (${ol}) का है।`,
    long: (p: number) => `इसके ${p}% वाक्य 25 शब्दों से लंबे हैं।`,
    original: "मूल", summary: "सारांश",
    today: "आज",
    days: (d: number) => (d === 0 ? "आज" : `${d} दिन`),
    charges: "शुल्क", fees: "फ़ीस", credits: "छूट और भुगतान", due: "अभी देय",
  },
};

/** How hard the original is to read, next to how hard Plainly's summary is. */
export function ReadabilityNote({ text, summary }: { text: string; summary: string }) {
  const lang = useUiLang();
  const L = V[lang];
  const orig = useMemo(() => readability(text), [text]);
  const sumRaw = useMemo(() => readability(summary), [summary]);
  if (!orig) return null;
  // Only compare when the summary is actually easier; otherwise just describe the original.
  const sum = sumRaw && sumRaw.grade < orig.grade ? sumRaw : null;
  const max = 20;
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-card px-4 py-3 text-sm">
      <BookOpenCheck className="size-5 shrink-0 text-primary" aria-hidden />
      <p className="min-w-0 flex-1 text-pretty">
        {sum ? L.read(orig.grade, gradeLabel(orig.grade, lang), sum.grade, gradeLabel(sum.grade, lang)) : L.readOnly(orig.grade, gradeLabel(orig.grade, lang))}{" "}
        {orig.longSentences >= 20 && <span className="text-muted-foreground">{L.long(orig.longSentences)}</span>}
      </p>
      <div className="w-36 space-y-1 text-[11px] text-muted-foreground" aria-hidden>
        {[
          { label: L.original, v: orig.grade, tone: "bg-risk-medium" },
          ...(sum ? [{ label: L.summary, v: sum.grade, tone: "bg-safe" }] : []),
        ].map((r) => (
          <div key={r.label} className="flex items-center gap-2">
            <span className="w-12 shrink-0">{r.label}</span>
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
              <span className={cn("block h-full rounded-full", r.tone)} style={{ width: `${(r.v / max) * 100}%` }} />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Upcoming deadlines placed on a line from today, so the closest ones stand out. */
export function DateTimeline({ a }: { a: Analysis }) {
  const L = V[useUiLang()];
  const today = todayIso();
  const items = a.deadlines
    .filter((d) => d.date >= today)
    .map((d) => ({ d, days: daysBetween(today, d.date) }))
    .slice(0, 8);
  if (!items.length) return null;
  const span = Math.max(30, ...items.map((i) => i.days));
  return (
    <div className="mb-5 rounded-xl border border-border bg-background px-4 pt-4 pb-3" aria-hidden>
      <div className="relative h-16">
        <div className="absolute top-3 right-2 left-2 h-0.5 rounded bg-border" />
        <div className="absolute top-1.5 left-2 flex flex-col items-start">
          <span className="size-3.5 rounded-full border-2 border-foreground bg-background" />
          <span className="mt-1.5 text-[11px] font-medium">{L.today}</span>
        </div>
        {items.map(({ d, days }, i) => {
          const left = 8 + (days / span) * 84;
          return (
            <div key={d.id} className="absolute top-1.5 flex -translate-x-1/2 flex-col items-center" style={{ left: `${left}%` }} title={`${formatDate(d.date)} · ${d.label}`}>
              <span
                className={cn(
                  "size-3.5 rounded-full ring-2 ring-background",
                  d.severity === "high" ? "bg-risk-high" : d.severity === "medium" ? "bg-risk-medium" : "bg-risk-low",
                )}
              />
              <span className={cn("mt-1.5 text-[11px] font-mono whitespace-nowrap", i % 2 && "mt-6", days <= 14 ? "text-risk-high" : "text-muted-foreground")}>
                {L.days(days)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Charges, fees, credits and the amount due as one bar, so the totals read at a glance. */
export function MoneyBreakdown({ a }: { a: Analysis }) {
  const L = V[useUiLang()];
  const items = a.money.filter((m) => m.currency !== "%");
  const currency = items[0]?.currency ?? "USD";
  const sum = (k: string[]) => items.filter((m) => k.includes(m.kind) && m.currency === currency).reduce((n, m) => n + Math.abs(m.amount), 0);
  const parts = [
    { label: L.charges, v: sum(["charge", "other"]), tone: "bg-primary/70" },
    { label: L.fees, v: sum(["fee"]), tone: "bg-risk-medium" },
    { label: L.credits, v: sum(["credit"]), tone: "bg-safe" },
  ].filter((p) => p.v > 0);
  const dueItems = items.filter((m) => m.kind === "due" && m.currency === currency);
  const due = dueItems.length ? Math.max(...dueItems.map((m) => m.amount)) : 0;
  if (parts.length < 2 && !due) return null;
  const total = parts.reduce((n, p) => n + p.v, 0) || 1;
  return (
    <div className="mb-5 space-y-2.5">
      <div className="flex h-3 overflow-hidden rounded-full bg-muted" aria-hidden>
        {parts.map((p) => (
          <span key={p.label} className={cn("h-full", p.tone)} style={{ width: `${(p.v / total) * 100}%` }} />
        ))}
      </div>
      <dl className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
        {parts.map((p) => (
          <div key={p.label} className="flex items-center gap-1.5">
            <span className={cn("size-2.5 rounded-sm", p.tone)} aria-hidden />
            <dt className="text-muted-foreground">{p.label}</dt>
            <dd className="font-mono tabular-nums">{formatMoney(p.v, currency)}</dd>
          </div>
        ))}
        {due > 0 && (
          <div className="flex items-center gap-1.5 font-medium">
            <dt>{L.due}</dt>
            <dd className="font-mono tabular-nums">{formatMoney(due, currency)}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}
