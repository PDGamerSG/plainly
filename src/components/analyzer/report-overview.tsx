"use client";

import { useSyncExternalStore } from "react";
import { Banknote, CalendarClock, Check, ShieldAlert, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { daysBetween, formatMoney, todayIso, type Analysis, type ActionItem, type Severity } from "@/lib/analysis";
import { formatDate } from "@/lib/analysis/extract";
import { useUiLang } from "@/lib/i18n";
import { jumpTo } from "./report-section";

const OV = {
  en: {
    due: "Amount due", none: "None found", next: "Next deadline", noDate: "No deadline",
    inDays: (d: number) => (d === 0 ? "Today" : d === 1 ? "Tomorrow" : d > 0 ? `In ${d} days` : `${-d} days ago`),
    flags: "Important flags", of: (h: number, t: number) => `${h} of ${t}`, scam: "Scam risk",
    safe: "Looks normal", careful: "Be careful", likely: "Likely scam",
    done: (d: number, t: number) => `${d} of ${t} done`, all: "All done. Keep this document somewhere safe.",
  },
  hi: {
    due: "देय रकम", none: "नहीं मिली", next: "अगली आख़िरी तारीख", noDate: "कोई तारीख नहीं",
    inDays: (d: number) => (d === 0 ? "आज" : d === 1 ? "कल" : d > 0 ? `${d} दिन में` : `${-d} दिन पहले`),
    flags: "ज़रूरी चेतावनियाँ", of: (h: number, t: number) => `${t} में से ${h}`, scam: "धोखाधड़ी का जोखिम",
    safe: "सामान्य", careful: "सावधान रहें", likely: "शायद धोखाधड़ी",
    done: (d: number, t: number) => `${t} में से ${d} पूरे`, all: "सब हो गया। इस दस्तावेज़ को सँभालकर रखें।",
  },
};

/** Four tiles that answer: how much, by when, how risky, is it a scam. Each jumps to its section. */
export function AtAGlance({ a }: { a: Analysis }) {
  const L = OV[useUiLang()];
  const today = todayIso();
  const due = a.money.filter((m) => m.kind === "due" && m.currency !== "%").sort((x, y) => y.amount - x.amount)[0];
  const upcoming = a.deadlines.filter((d) => d.date >= today);
  const next = upcoming.find((d) => d.severity === "high") ?? upcoming[0];
  const days = next ? daysBetween(today, next.date) : null;
  const high = a.risks.filter((r) => r.severity === "high").length;
  const scamTone = a.scam.verdict === "likely_scam" ? "text-risk-high" : a.scam.verdict === "be_careful" ? "text-risk-medium" : "text-safe";

  const tiles = [
    { href: "#money", icon: Banknote, label: L.due, value: due ? formatMoney(due.amount, due.currency) : L.none, sub: null as string | null, tone: due ? "" : "text-muted-foreground" },
    {
      href: "#dates",
      icon: CalendarClock,
      label: L.next,
      value: next ? formatDate(next.date) : L.noDate,
      sub: days !== null ? L.inDays(days) : null,
      tone: days !== null && days <= 14 ? "text-risk-high" : next ? "" : "text-muted-foreground",
    },
    { href: "#flags", icon: TriangleAlert, label: L.flags, value: L.of(high, a.risks.length), sub: null, tone: high ? "text-risk-high" : "text-safe" },
    {
      href: "#scam",
      icon: ShieldAlert,
      label: L.scam,
      value: `${a.scam.score}/100`,
      sub: a.scam.verdict === "likely_scam" ? L.likely : a.scam.verdict === "be_careful" ? L.careful : L.safe,
      tone: scamTone,
    },
  ];

  return (
    <dl className="grid grid-cols-2 gap-2 xl:grid-cols-4">
      {tiles.map((t) => (
        <a key={t.href} href={t.href} onClick={(e) => jumpTo(e, t.href.slice(1))} className="group rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-primary/50">
          <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <t.icon className="size-3.5" aria-hidden /> {t.label}
          </dt>
          <dd className={cn("mt-1 font-serif text-xl leading-tight tabular-nums", t.tone)}>{t.value}</dd>
          {t.sub && <dd className={cn("text-xs", t.tone || "text-muted-foreground")}>{t.sub}</dd>}
        </a>
      ))}
    </dl>
  );
}

const DONE_PREFIX = "plainly.done.";
const subscribe = (cb: () => void) => {
  window.addEventListener("plainly:done", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("plainly:done", cb);
    window.removeEventListener("storage", cb);
  };
};

function toggleDone(key: string, id: string) {
  const cur = new Set<string>(JSON.parse(localStorage.getItem(key) ?? "[]"));
  if (cur.has(id)) cur.delete(id);
  else cur.add(id);
  localStorage.setItem(key, JSON.stringify([...cur]));
  window.dispatchEvent(new Event("plainly:done"));
}

const SEV_STYLE: Record<Severity, string> = {
  high: "border-risk-high/30 bg-risk-high/[0.05]",
  medium: "border-risk-medium/30 bg-risk-medium/[0.05]",
  low: "border-border bg-background",
};

/** The to-do list as a checklist. Ticks are remembered on this device for this report. */
export function Checklist({ actions, storeKey }: { actions: ActionItem[]; storeKey: string }) {
  const L = OV[useUiLang()];
  const key = DONE_PREFIX + storeKey;
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(key) ?? "[]", () => "[]");
  const done = new Set<string>(JSON.parse(raw));
  const count = actions.filter((x) => done.has(x.id)).length;
  const today = todayIso();

  return (
    <div className="space-y-3">
      <div>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{count === actions.length && actions.length ? L.all : L.done(count, actions.length)}</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-safe transition-[width] duration-300" style={{ width: `${actions.length ? (count / actions.length) * 100 : 0}%` }} />
        </div>
      </div>
      <ol className="space-y-2">
        {actions.map((x) => {
          const isDone = done.has(x.id);
          const d = x.dueDate ? daysBetween(today, x.dueDate) : null;
          return (
            <li key={x.id}>
              <label className={cn("flex cursor-pointer gap-3 rounded-lg border p-3.5 transition-opacity", SEV_STYLE[x.priority], isDone && "opacity-60")}>
                <input type="checkbox" className="peer sr-only" checked={isDone} onChange={() => toggleDone(key, x.id)} />
                <span
                  className={cn(
                    "mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border-2 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring",
                    isDone ? "border-safe bg-safe text-white" : "border-foreground/40 bg-card",
                  )}
                  aria-hidden
                >
                  {isDone && <Check className="size-3.5" strokeWidth={3} />}
                </span>
                <span className="flex-1">
                  <span className={cn("block text-pretty", isDone && "line-through")}>{x.text}</span>
                  {d !== null && (
                    <span className={cn("mt-0.5 block text-xs", d <= 14 && d >= 0 && !isDone ? "text-risk-high" : "text-muted-foreground")}>
                      {formatDate(x.dueDate!)} · {L.inDays(d)}
                    </span>
                  )}
                </span>
              </label>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
