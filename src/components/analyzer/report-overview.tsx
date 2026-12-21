"use client";

import { useSyncExternalStore } from "react";
import { amountDue } from "@/lib/analysis/headline";
import { Banknote, CalendarClock, Check, ShieldAlert, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { daysBetween, formatMoney, todayIso, type Analysis, type ActionItem, type Severity } from "@/lib/analysis";
import { formatDate } from "@/lib/analysis/extract";
import { DONE_PREFIX } from "@/lib/doc-progress";
import { useUiLang } from "@/lib/i18n";
import { localDates } from "@/lib/hindi";
import { jumpTo } from "./report-section";

const OV = {
  en: {
    due: "Amount due", none: "None found", next: "Next deadline", noDate: "No deadline",
    inDays: (d: number) => (d === 0 ? "Today" : d === 1 ? "Tomorrow" : d > 0 ? `In ${d} days` : `${-d} days ago`),
    signs: "Warning signs", flags: "Important flags", of: (h: number, t: number) => `${h} of ${t}`, scam: "Scam risk",
    safe: "No signs found", careful: "Be careful", likely: "Likely scam",
    amounts: (n: number) => `${n} ${n === 1 ? "amount" : "amounts"} found · see the breakdown`, read: "Read these first",
    done: (d: number, t: number) => `${d} of ${t} done`, all: "All done. Keep this document somewhere safe.",
  },
  hi: {
    due: "देय रकम", none: "नहीं मिली", next: "अगली आख़िरी तारीख", noDate: "कोई तारीख नहीं",
    inDays: (d: number) => (d === 0 ? "आज" : d === 1 ? "कल" : d > 0 ? `${d} दिन में` : `${-d} दिन पहले`),
    flags: "ज़रूरी चेतावनियाँ", of: (h: number, t: number) => `${t} में से ${h}`, scam: "धोखाधड़ी का जोखिम",
    safe: "संकेत नहीं मिले", careful: "सावधान रहें", likely: "शायद धोखाधड़ी",
    signs: "धोखे के संकेत",
    amounts: (n: number) => `${n} रकमें मिलीं · पूरा ब्योरा देखें`, read: "पहले इन्हें पढ़ें",
    done: (d: number, t: number) => `${t} में से ${d} पूरे`, all: "सब हो गया। इस दस्तावेज़ को सँभालकर रखें।",
  },
};

/** Four links that answer: how much, by when, how risky, is it a scam. Each jumps to its section. */
export function AtAGlance({ a }: { a: Analysis }) {
  const lang = useUiLang();
  const L = OV[lang];
  const today = todayIso();
  const due = amountDue(a);
  const upcoming = a.deadlines.filter((d) => d.date >= today);
  const next = upcoming.find((d) => d.severity === "high") ?? upcoming[0];
  const days = next ? daysBetween(today, next.date) : null;
  const high = a.risks.filter((r) => r.severity === "high").length;
  const scamTone = a.scam.verdict === "likely_scam" ? "text-risk-high" : a.scam.verdict === "be_careful" ? "text-risk-medium" : "text-safe";

  const tiles = [
    {
      href: "#money",
      icon: Banknote,
      label: L.due,
      value: due ? formatMoney(due.amount, due.currency) : L.none,
      sub: due ? L.amounts(a.money.length) : null,
      tone: due ? "" : "text-muted-foreground",
      lead: due ? "primary" : null,
    },
    {
      href: "#dates",
      icon: CalendarClock,
      label: L.next,
      value: next ? localDates(formatDate(next.date), lang) : L.noDate,
      sub: days !== null ? L.inDays(days) : null,
      tone: days !== null && days <= 14 ? "text-risk-high" : next ? "" : "text-muted-foreground",
      lead: null,
    },
    // A scam has no terms worth flagging. What counts there is how many signs gave it away.
    a.scam.verdict === "likely_scam"
      ? { href: "#scam", icon: TriangleAlert, label: L.signs, value: String(a.scam.signals.length), sub: L.read, tone: "text-risk-high", lead: null }
      : { href: "#flags", icon: TriangleAlert, label: L.flags, value: L.of(high, a.risks.length), sub: high ? L.read : null, tone: high ? "text-risk-high" : "text-safe", lead: null },
    {
      href: "#scam",
      icon: ShieldAlert,
      label: L.scam,
      value: `${a.scam.score}/100`,
      sub: a.scam.verdict === "likely_scam" ? L.likely : a.scam.verdict === "be_careful" ? L.careful : L.safe,
      tone: scamTone,
      lead: a.scam.verdict === "likely_scam" ? "risk" : null,
    },
  ];
  // The lead cell is what matters most: a likely scam, else the amount asked for, else the next date.
  const leadIndex = tiles.findIndex((t) => t.lead === "risk") >= 0 ? 3 : due ? 0 : 1;
  const lead = tiles[leadIndex];
  const rest = tiles.filter((_, i) => i !== leadIndex);
  const risk = lead.lead === "risk";

  return (
    <div className="@container">
    <div className="grid overflow-hidden rounded-2xl border border-border bg-card @2xl:grid-cols-[minmax(0,0.38fr)_minmax(0,1fr)]">
      <a
        href={lead.href}
        onClick={(e) => jumpTo(e, lead.href.slice(1))}
        className={cn(
          "relative flex flex-col items-start overflow-hidden border-b p-5 @2xl:border-r @2xl:border-b-0",
          risk ? "border-risk-high/25 bg-risk-high/[0.08]" : "border-brand/20 bg-brand/[0.07]",
        )}
      >
        <p className={cn("flex items-center gap-1.5 text-[13px] font-medium", risk ? "text-risk-high" : "text-brand")}>
          <lead.icon className="size-4" aria-hidden /> {lead.label}
        </p>
        <p className={cn("figure relative z-10 mt-3 text-[clamp(1.75rem,2.6vw,2.4rem)] leading-none whitespace-nowrap", lead.tone)}>{lead.value}</p>
        {lead.sub && <p className={cn("relative z-10 mt-3 text-xs", risk ? "text-risk-high" : "text-brand")}>{lead.sub}</p>}
        <lead.icon className={cn("pointer-events-none absolute -right-3 -bottom-5 size-28 -rotate-12", risk ? "text-risk-high/10" : "text-brand/10")} aria-hidden />
      </a>
      <div className="grid @md:grid-cols-3">
        {rest.map((t) => (
          <a
            key={t.label}
            href={t.href}
            onClick={(e) => jumpTo(e, t.href.slice(1))}
            className="flex flex-col border-b border-border px-5 py-4 transition-colors last:border-b-0 hover:bg-accent @md:border-r @md:border-b-0 @md:py-5 @md:last:border-r-0"
          >
            <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
              <t.icon className="size-3.5" aria-hidden /> {t.label}
            </p>
            <p className={cn("figure mt-2 text-[clamp(1.2rem,1.6vw,1.5rem)] leading-tight", t.tone)}>{t.value}</p>
            {t.sub && <p className="mt-1.5 text-xs text-muted-foreground">{t.sub}</p>}
          </a>
        ))}
      </div>
    </div>
    </div>
  );
}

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
  const lang = useUiLang();
  const L = OV[lang];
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
                      {localDates(formatDate(x.dueDate!), lang)} · {L.inDays(d)}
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
