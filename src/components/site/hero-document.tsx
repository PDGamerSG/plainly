"use client";

import {
  Archive,
  Banknote,
  CalendarClock,
  Check,
  ChevronRight,
  FileText,
  LayoutDashboard,
  ScanSearch,
  ShieldAlert,
  TriangleAlert,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useUiLang } from "@/lib/i18n";

const C = {
  en: {
    crumb: ["Workspace", "Report"],
    title: "Medical bill from Riverside Community Hospital",
    type: "Medical bill",
    nav: ["Overview", "Analyze", "Vault"],
    masked: "7 personal details masked",
    due: "Amount due",
    dueSub: "Could drop to $1,458 if the duplicate is removed",
    next: "Next deadline",
    nextVal: "Jan 14",
    nextSub: "On the bill",
    flags: "Important flags",
    flagsVal: "3 of 4",
    flagsSub: "Read these first",
    scam: "Scam risk",
    scamSub: "No signs found",
    charges: "Charges",
    cols: ["Line", "Billed", "Check"],
    rows: [
      ["Emergency dept. visit, level 4", "$1,840.00", "ok", "Looks right"],
      ["CT scan, head w/o contrast", "$2,310.00", "dup", "Duplicate?"],
      ["CT scan, head w/o contrast", "$2,310.00", "dup", "Duplicate?"],
      ["Lab panel, comprehensive", "$412.00", "ok", "Looks right"],
      ["Insurance adjustment", "−$3,104.00", "credit", "Credit"],
    ],
    todo: "To do next",
    steps: ["Ask for an itemized bill", "Dispute the second CT scan", "Ask them to pause late fees"],
    letter: "Dispute letter ready",
  },
  hi: {
    crumb: ["कार्यक्षेत्र", "रिपोर्ट"],
    title: "Riverside Community Hospital का मेडिकल बिल",
    type: "मेडिकल बिल",
    nav: ["सारांश", "समझें", "मेरे दस्तावेज़"],
    masked: "7 निजी जानकारियाँ छिपाई गईं",
    due: "देय रकम",
    dueSub: "दोहरा शुल्क हटे तो $1,458 रह सकता है",
    next: "अगली आख़िरी तारीख",
    nextVal: "14 जनवरी",
    nextSub: "बिल पर लिखी",
    flags: "ज़रूरी चेतावनियाँ",
    flagsVal: "4 में से 3",
    flagsSub: "पहले इन्हें पढ़ें",
    scam: "धोखाधड़ी का जोखिम",
    scamSub: "संकेत नहीं मिले",
    charges: "शुल्क",
    cols: ["लाइन", "बिल", "जाँच"],
    rows: [
      ["इमरजेंसी विज़िट, लेवल 4", "$1,840.00", "ok", "सही लगता है"],
      ["CT स्कैन, सिर", "$2,310.00", "dup", "दोहरा?"],
      ["CT स्कैन, सिर", "$2,310.00", "dup", "दोहरा?"],
      ["लैब पैनल", "$412.00", "ok", "सही लगता है"],
      ["बीमा समायोजन", "−$3,104.00", "credit", "छूट"],
    ],
    todo: "आगे क्या करें",
    steps: ["विस्तृत बिल माँगें", "दूसरे CT स्कैन पर आपत्ति करें", "लेट फ़ीस रोकने को कहें"],
    letter: "आपत्ति पत्र तैयार",
  },
};

const PILL: Record<string, string> = {
  ok: "border-safe/25 bg-safe/10 text-safe",
  dup: "border-risk-high/25 bg-risk-high/10 text-risk-high",
  credit: "border-risk-low/25 bg-risk-low/10 text-risk-low",
};

/**
 * Static picture of a Plainly report for the landing page: the same layout as
 * the real report, filled with a fictional hospital bill.
 */
export function HeroDocument() {
  const c = C[useUiLang()];
  return (
    <div className="relative" aria-hidden>
      <div className="overflow-hidden rounded-2xl border border-border bg-background shadow-[0_1px_2px_rgb(0_0_0/4%),0_32px_64px_-32px_rgb(24_24_27/28%)]">
        {/* Window bar */}
        <div className="flex h-11 items-center gap-3 border-b border-border bg-sidebar px-4">
          <span className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-foreground/15" />
            <span className="size-2.5 rounded-full bg-foreground/15" />
            <span className="size-2.5 rounded-full bg-foreground/15" />
          </span>
          <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
            {c.crumb[0]} <ChevronRight className="size-3 opacity-60" /> {c.crumb[1]} <ChevronRight className="hidden size-3 opacity-60 sm:block" />
            <span className="hidden truncate font-medium text-secondary-foreground sm:inline">{c.title}</span>
          </span>
        </div>

        <div className="grid md:grid-cols-[176px_minmax(0,1fr)]">
          {/* Mini sidebar */}
          <div className="hidden flex-col gap-1 border-r border-border bg-sidebar p-3 md:flex">
            <span className="mb-2 flex h-8 items-center justify-center rounded-lg bg-primary text-xs font-medium text-primary-foreground">+ {c.type}</span>
            {[LayoutDashboard, ScanSearch, Archive].map((Icon, i) => (
              <span
                key={i}
                className={cn("flex h-8 items-center gap-2 rounded-lg px-2 text-xs", i === 1 ? "bg-brand/10 font-medium text-brand" : "text-muted-foreground")}
              >
                <Icon className="size-3.5" /> {c.nav[i]}
              </span>
            ))}
            <span className="mt-3 border-t border-border pt-3 text-[11px] text-muted-foreground">{c.todo}</span>
            {c.steps.map((s, i) => (
              <span key={s} className={cn("truncate border-l-2 py-0.5 pl-2 text-[11px]", i === 0 ? "border-brand text-foreground" : "border-transparent text-muted-foreground")}>
                {s}
              </span>
            ))}
          </div>

          <div className="min-w-0 p-4 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] text-muted-foreground">{c.type}</span>
              <span className="rounded-full border border-safe/25 bg-safe/10 px-2.5 py-0.5 text-[11px] text-safe">{c.masked}</span>
            </div>
            <p className="mt-2.5 font-display text-lg leading-tight sm:text-2xl">{c.title}</p>

            {/* Summary */}
            <div className="mt-4 grid overflow-hidden rounded-xl border border-border bg-card sm:grid-cols-[minmax(0,0.42fr)_minmax(0,1fr)]">
              <div className="relative overflow-hidden border-b border-brand/20 bg-brand/[0.07] p-4 sm:border-r sm:border-b-0">
                <p className="flex items-center gap-1.5 text-xs font-medium text-brand">
                  <Banknote className="size-3.5" /> {c.due}
                </p>
                <p className="figure mt-2 text-[28px] leading-none">$3,768.00</p>
                <p className="mt-2 text-[11px] leading-snug text-brand">{c.dueSub}</p>
                <Banknote className="pointer-events-none absolute -right-3 -bottom-4 size-20 -rotate-12 text-brand/10" />
              </div>
              <div className="grid grid-cols-3">
                {[
                  { icon: CalendarClock, l: c.next, v: c.nextVal, s: c.nextSub, tone: "text-risk-high" },
                  { icon: TriangleAlert, l: c.flags, v: c.flagsVal, s: c.flagsSub, tone: "text-risk-high" },
                  { icon: ShieldAlert, l: c.scam, v: "0/100", s: c.scamSub, tone: "text-safe" },
                ].map((t) => (
                  <div key={t.l} className="min-w-0 border-r border-border p-3 last:border-r-0 sm:p-4">
                    <p className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                      <t.icon className="size-3 shrink-0" /> {t.l}
                    </p>
                    <p className={cn("figure mt-1.5 text-base sm:text-lg", t.tone)}>{t.v}</p>
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{t.s}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Charges */}
            <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_200px]">
              <div className="overflow-hidden rounded-xl border border-border bg-card">
                <p className="flex items-center gap-2 px-4 pt-3 pb-2 text-[13px] font-semibold">
                  {c.charges} <span className="rounded-full border border-border px-1.5 text-[10px] font-normal text-muted-foreground">5</span>
                </p>
                <table className="w-full table-fixed text-left text-xs">
                  <thead>
                    <tr className="border-y border-border/70 text-[11px] text-muted-foreground">
                      <th className="py-1.5 pl-4 font-normal">{c.cols[0]}</th>
                      <th className="w-24 py-1.5 text-right font-normal">{c.cols[1]}</th>
                      <th className="w-32 py-1.5 pr-4 pl-3 font-normal">{c.cols[2]}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.rows.map(([label, amt, kind, pill], i) => (
                      <tr key={i} className={cn("border-b border-border/60 last:border-b-0", kind === "dup" && "bg-risk-high/[0.035]")}>
                        <td className="truncate py-2 pl-4">{label}</td>
                        <td className="py-2 text-right whitespace-nowrap tabular-nums">{amt}</td>
                        <td className="py-2 pr-4 pl-3">
                          <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-px text-[10px] font-medium whitespace-nowrap", PILL[kind])}>
                            {kind === "ok" && <Check className="size-2.5" />}
                            {pill}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="hidden rounded-xl border border-border bg-card p-3 lg:block">
                <p className="text-[13px] font-semibold">{c.todo}</p>
                <ol className="mt-2 space-y-2">
                  {c.steps.map((s, i) => (
                    <li key={s} className="flex gap-2 text-[11px] leading-snug">
                      <span className="grid size-4 shrink-0 place-items-center rounded-full border border-border text-[9px] text-brand">{i + 1}</span>
                      {s}
                    </li>
                  ))}
                </ol>
                <p className="mt-3 flex items-center gap-1.5 border-t border-border pt-2.5 text-[11px] font-medium text-brand">
                  <FileText className="size-3" /> {c.letter}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
