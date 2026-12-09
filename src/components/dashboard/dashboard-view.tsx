"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Banknote,
  CalendarClock,
  CalendarPlus,
  Check,
  FilePlus2,
  FileText,
  LayoutDashboard,
  Search,
  ShieldAlert,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { PageHeading } from "@/components/app-shell/app-sidebar";
import { cn } from "@/lib/utils";
import { useVault, type VaultEntry } from "@/lib/client/vault";
import { loadExamples } from "@/lib/client/examples";
import { daysBetween, formatMoney, todayIso } from "@/lib/analysis";
import { formatDate } from "@/lib/analysis/extract";
import { DOC_TYPE_LABELS, type DocType } from "@/lib/analysis/types";
import { summarizeDoc, type DocSummary, type Progress } from "@/lib/doc-progress";
import { buildIcs, downloadFile } from "@/lib/ics";
import { SAMPLES, SAMPLE_HI } from "@/lib/samples";
import { useUiLang } from "@/lib/i18n";

const DOC_TYPE_HI: Record<DocType, string> = {
  medical_bill: "मेडिकल बिल",
  insurance: "बीमा",
  lease: "किराया अनुबंध",
  loan_credit: "लोन या क्रेडिट",
  utility_bill: "बिल (बिजली, फ़ोन…)",
  tax_government: "टैक्स या सरकारी",
  employment: "नौकरी",
  subscription_contract: "सदस्यता अनुबंध",
  legal_notice: "कानूनी नोटिस",
  message: "मैसेज या ईमेल",
  other: "दस्तावेज़",
};

const T = {
  en: {
    kicker: "Your documents at a glance",
    title: "What you owe, sign and answer.",
    sub: "Every saved document in one place: the money asked for, the dates that matter and what still needs doing. Stored only in this browser.",
    newDoc: "New document",
    exportDates: "Export dates",
    owed: "Total asked for",
    across: (n: number) => `across ${n} ${n === 1 ? "document" : "documents"}`,
    nothingOwed: "Nothing owed",
    next: "Next deadline",
    none: "No dates ahead",
    flags: "Important flags",
    flagsSub: (n: number) => (n ? `in ${n} ${n === 1 ? "document" : "documents"}` : "Nothing urgent"),
    scams: "Scams caught",
    scamsSub: (n: number) => (n ? "Do not reply or pay" : "None found"),
    docs: "Documents",
    search: "Search documents",
    all: "All",
    attention: "Needs attention",
    status: { scam: "Likely scam", overdue: "Overdue", action: "Needs action", soon: "Due soon", clear: "On track", disputed: "Disputed", paid: "Paid", done: "Done" },
    overdueTitle: (n: number) => `${n} ${n === 1 ? "document is" : "documents are"} past an important date`,
    overdueSub: "Open each one to see what was due. If it is already handled, mark it paid or done on the report.",
    cols: { doc: "Document", type: "Type", next: "Next date", due: "Amount", status: "Status" },
    noMatch: "No documents match.",
    todo: "To do next",
    todoIntro: "The most urgent steps across your documents.",
    allDone: "Nothing waiting.",
    allDoneSub: "Every saved document is on track.",
    coming: "Coming up",
    noComing: "No upcoming dates.",
    inDays: (d: number) => (d === 0 ? "Today" : d === 1 ? "Tomorrow" : `In ${d} days`),
    open: "Open report",
    emptyTitle: "Nothing saved yet.",
    emptySub: "Open a document and press Save, or load six example documents to see how the overview works. Examples stay on this device and can be removed any time.",
    loadExamples: "Load example documents",
    loaded: "Six example documents added.",
    example: "example",
    samples: "Or try one document",
    tryIt: "Try it",
    exported: "Calendar file downloaded.",
    noDates: "No upcoming dates to export.",
    savedOn: "Saved",
    types: "By type",
  },
  hi: {
    kicker: "आपके दस्तावेज़ एक नज़र में",
    title: "क्या देना है, क्या साइन करना है, किसका जवाब देना है।",
    sub: "हर सेव किया दस्तावेज़ एक जगह: माँगी गई रकम, ज़रूरी तारीखें और जो काम बाकी है। सिर्फ़ इसी ब्राउज़र में रखा जाता है।",
    newDoc: "नया दस्तावेज़",
    exportDates: "तारीखें कैलेंडर में",
    owed: "कुल माँगी गई रकम",
    across: (n: number) => `${n} दस्तावेज़ों में`,
    nothingOwed: "कुछ बकाया नहीं",
    next: "अगली आख़िरी तारीख",
    none: "आगे कोई तारीख नहीं",
    flags: "ज़रूरी चेतावनियाँ",
    flagsSub: (n: number) => (n ? `${n} दस्तावेज़ों में` : "कुछ ज़रूरी नहीं"),
    scams: "पकड़े गए धोखे",
    scamsSub: (n: number) => (n ? "जवाब या पैसे न भेजें" : "कोई नहीं मिला"),
    docs: "दस्तावेज़",
    search: "दस्तावेज़ खोजें",
    all: "सभी",
    attention: "ध्यान दें",
    status: { scam: "शायद धोखा", overdue: "तारीख निकल गई", action: "काम बाकी", soon: "जल्द देय", clear: "ठीक है", disputed: "आपत्ति की", paid: "भुगतान हुआ", done: "पूरा" },
    overdueTitle: (n: number) => `${n} दस्तावेज़ों की ज़रूरी तारीख निकल चुकी है`,
    overdueSub: "हर एक खोलकर देखें कि क्या देय था। अगर काम हो चुका है, तो रिपोर्ट पर उसे भुगतान हुआ या पूरा चिह्नित करें।",
    cols: { doc: "दस्तावेज़", type: "प्रकार", next: "अगली तारीख", due: "रकम", status: "स्थिति" },
    noMatch: "कोई दस्तावेज़ नहीं मिला।",
    todo: "आगे क्या करें",
    todoIntro: "आपके दस्तावेज़ों में सबसे ज़रूरी काम।",
    allDone: "कुछ बाकी नहीं।",
    allDoneSub: "हर सेव किया दस्तावेज़ ठीक है।",
    coming: "आने वाली तारीखें",
    noComing: "आगे कोई तारीख नहीं।",
    inDays: (d: number) => (d === 0 ? "आज" : d === 1 ? "कल" : `${d} दिन में`),
    open: "रिपोर्ट खोलें",
    emptyTitle: "अभी कुछ सेव नहीं है।",
    emptySub: "कोई दस्तावेज़ खोलकर “सेव करें” दबाएँ, या छह उदाहरण दस्तावेज़ जोड़कर देखें कि यह पेज कैसे काम करता है। उदाहरण सिर्फ़ इसी डिवाइस पर रहते हैं।",
    loadExamples: "उदाहरण दस्तावेज़ जोड़ें",
    loaded: "छह उदाहरण दस्तावेज़ जोड़े गए।",
    example: "उदाहरण",
    samples: "या एक दस्तावेज़ आज़माएँ",
    tryIt: "आज़माएँ",
    exported: "कैलेंडर फ़ाइल डाउनलोड हो गई।",
    noDates: "आगे की कोई तारीख नहीं है।",
    savedOn: "सेव",
    types: "प्रकार के हिसाब से",
  },
};

type Status = Progress;

const STATUS_STYLE: Record<Status, string> = {
  scam: "border-risk-high/25 bg-risk-high/10 text-risk-high",
  overdue: "border-risk-high/25 bg-risk-high/10 text-risk-high",
  action: "border-risk-medium/25 bg-risk-medium/10 text-risk-medium",
  soon: "border-brand/25 bg-brand/10 text-brand",
  clear: "border-safe/25 bg-safe/10 text-safe",
  disputed: "border-risk-low/25 bg-risk-low/10 text-risk-low",
  paid: "border-border bg-muted text-muted-foreground",
  done: "border-border bg-muted text-muted-foreground",
};

interface Row extends DocSummary {
  e: VaultEntry;
  status: Status;
}

function StatusPill({ r, label }: { r: Row; label: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap", STATUS_STYLE[r.status])}>
      {(r.status === "clear" || r.status === "paid" || r.status === "done") && <Check className="size-3" aria-hidden />}
      {r.status === "scam" && <ShieldAlert className="size-3" aria-hidden />}
      {label}
      {r.high > 0 && !r.finished && r.status !== "disputed" && <span className="tabular-nums opacity-80">· {r.high}</span>}
    </span>
  );
}

const noop = () => () => {};
const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

function summarize(e: VaultEntry, today: string): Row {
  const d = summarizeDoc(e.analysis, e.status, today);
  return { ...d, e, status: d.progress };
}

export function DashboardView() {
  const lang = useUiLang();
  const L = T[lang];
  const hydrated = useHydrated();
  const entries = useVault();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [type, setType] = useState<DocType | "all">("all");
  const today = hydrated ? todayIso() : "";

  const rows = useMemo(() => (today ? entries.map((e) => summarize(e, today)) : []), [entries, today]);
  const owed = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of rows) if (r.due && !r.finished) m.set(r.due.currency, (m.get(r.due.currency) ?? 0) + r.due.amount);
    return [...m];
  }, [rows]);
  const owingDocs = rows.filter((r) => r.due && !r.finished).length;
  const overdue = rows.filter((r) => r.status === "overdue");
  const timeline = useMemo(
    () =>
      rows
        .filter((r) => !r.finished)
        .flatMap((r) => r.e.analysis.deadlines.filter((d) => d.date >= today).map((d) => ({ d, r })))
        .sort((x, y) => x.d.date.localeCompare(y.d.date)),
    [rows, today],
  );
  const nextUp = timeline[0];
  const flagged = rows.filter((r) => r.high > 0);
  const scams = rows.filter((r) => r.status === "scam");
  const todos = useMemo(() => {
    const rank = { high: 0, medium: 1, low: 2 } as const;
    return rows
      .filter((r) => !r.finished && r.status !== "clear")
      .sort((x, y) => Number(y.status === "overdue") - Number(x.status === "overdue"))
      .flatMap((r) => r.e.analysis.actions.map((x) => ({ x, r })))
      .sort((p, n) => Number(n.r.status === "overdue") - Number(p.r.status === "overdue") || rank[p.x.priority] - rank[n.x.priority] || (p.x.dueDate ?? "9999").localeCompare(n.x.dueDate ?? "9999"))
      .slice(0, 5);
  }, [rows]);

  const types = useMemo(() => {
    const c = new Map<DocType, number>();
    for (const r of rows) c.set(r.e.analysis.docType, (c.get(r.e.analysis.docType) ?? 0) + 1);
    return [...c].sort((x, y) => y[1] - x[1]);
  }, [rows]);
  const shown = rows.filter(
    (r) =>
      (type === "all" || r.e.analysis.docType === type) &&
      (!q.trim() || `${r.e.analysis.title} ${r.e.fileName ?? ""} ${r.e.analysis.bottomLine}`.toLowerCase().includes(q.trim().toLowerCase())),
  );
  const typeLabel = (t: DocType) => (lang === "hi" ? DOC_TYPE_HI[t] : DOC_TYPE_LABELS[t]);

  const exportDates = () => {
    if (!timeline.length) return toast.info(L.noDates);
    downloadFile("plainly-deadlines.ics", buildIcs(timeline.map(({ d, r }) => ({ deadline: d, docTitle: r.e.analysis.title }))), "text/calendar");
    toast.success(L.exported);
  };

  const heading = (
    <PageHeading
      kicker={L.kicker}
      icon={LayoutDashboard}
      title={L.title}
      subtitle={L.sub}
      actions={
        <>
          {rows.length > 0 && (
            <Button variant="outline" size="lg" onClick={exportDates}>
              <CalendarPlus aria-hidden /> {L.exportDates}
            </Button>
          )}
          <Link href="/app" className={buttonVariants({ size: "lg" })}>
            <FilePlus2 aria-hidden /> {L.newDoc}
          </Link>
        </>
      }
    />
  );

  if (!hydrated) return heading;

  if (!rows.length) {
    return (
      <>
        {heading}
        <section className="grid overflow-hidden rounded-2xl border border-border bg-card lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="flex flex-col items-start gap-3 border-b border-border p-6 sm:p-8 lg:border-r lg:border-b-0">
            <span className="grid size-11 place-items-center rounded-xl border border-border bg-background text-brand">
              <Sparkles className="size-5" aria-hidden />
            </span>
            <h2 className="font-display text-2xl">{L.emptyTitle}</h2>
            <p className="max-w-md text-sm text-muted-foreground text-pretty">{L.emptySub}</p>
            <Button
              size="lg"
              className="mt-2"
              onClick={() => {
                loadExamples(L.example);
                toast.success(L.loaded);
              }}
            >
              {L.loadExamples}
            </Button>
          </div>
          <div className="p-6 sm:p-8">
            <p className="text-[13px] text-muted-foreground">{L.samples}</p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {SAMPLES.slice(0, 6).map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/app?sample=${s.id}`}
                    className="group flex h-full flex-col rounded-xl border border-border bg-background p-3.5 transition-colors hover:border-input hover:bg-accent"
                  >
                    <span className="text-sm font-medium">{lang === "hi" ? (SAMPLE_HI[s.id]?.title ?? s.title) : s.title}</span>
                    <span className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{lang === "hi" ? (SAMPLE_HI[s.id]?.blurb ?? s.blurb) : s.blurb}</span>
                    <span className="mt-2 flex items-center gap-1 text-xs font-medium text-brand">
                      {L.tryIt} <ArrowUpRight className="size-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      {heading}

      {/* Totals */}
      <section aria-label={L.kicker} className="@container">
        <dl className="grid overflow-hidden rounded-2xl border border-border bg-card @3xl:grid-cols-[minmax(0,0.34fr)_minmax(0,1fr)]">
          <div className="relative flex flex-col items-start overflow-hidden border-b border-brand/20 bg-brand/[0.07] p-6 @3xl:border-r @3xl:border-b-0">
            <dt className="flex items-center gap-1.5 text-[13px] font-medium text-brand">
              <Banknote className="size-4" aria-hidden /> {L.owed}
            </dt>
            <dd className={cn("figure relative z-10 mt-3 space-y-1.5 leading-none", owed.length > 1 ? "text-[clamp(1.5rem,2vw,1.9rem)]" : "text-[clamp(1.9rem,2.8vw,2.6rem)]")}>
              {owed.length ? owed.map(([c, v]) => <span key={c} className="block whitespace-nowrap">{formatMoney(v, c)}</span>) : L.nothingOwed}
            </dd>
            <dd className="relative z-10 mt-3 text-xs text-brand">{L.across(owingDocs)}</dd>
            <Banknote className="pointer-events-none absolute -right-4 -bottom-6 size-32 -rotate-12 text-brand/10" aria-hidden />
          </div>
          <div className="grid @xl:grid-cols-3">
            {[
              {
                icon: CalendarClock,
                label: L.next,
                value: nextUp ? formatDate(nextUp.d.date) : L.none,
                sub: nextUp ? `${L.inDays(daysBetween(today, nextUp.d.date))} · ${nextUp.r.e.analysis.title}` : "",
                tone: nextUp && daysBetween(today, nextUp.d.date) <= 14 ? "text-risk-high" : "",
              },
              { icon: TriangleAlert, label: L.flags, value: String(flagged.reduce((n, r) => n + r.high, 0)), sub: L.flagsSub(flagged.length), tone: flagged.length ? "text-risk-medium" : "text-safe" },
              { icon: ShieldAlert, label: L.scams, value: String(scams.length), sub: L.scamsSub(scams.length), tone: scams.length ? "text-risk-high" : "text-safe" },
            ].map((t) => (
              <div key={t.label} className="flex min-w-0 flex-col border-b border-border px-6 py-5 last:border-b-0 @xl:border-r @xl:border-b-0 @xl:last:border-r-0">
                <dt className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                  <t.icon className="size-3.5" aria-hidden /> {t.label}
                </dt>
                <dd className={cn("figure mt-2 text-[clamp(1.3rem,1.8vw,1.65rem)] leading-tight", t.tone)}>{t.value}</dd>
                {t.sub && <dd className="mt-1.5 truncate text-xs text-muted-foreground">{t.sub}</dd>}
              </div>
            ))}
          </div>
        </dl>
      </section>

      {overdue.length > 0 && (
        <div role="alert" className="mt-5 flex flex-wrap items-start gap-3 rounded-2xl border border-risk-high/25 bg-risk-high/[0.06] px-5 py-4">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-risk-high" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-risk-high">{L.overdueTitle(overdue.length)}</p>
            <p className="mt-0.5 text-[13px] text-muted-foreground">{L.overdueSub}</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {overdue.map((r) => (
                <li key={r.e.id}>
                  <Link href={`/report/${r.e.id}`} className="inline-flex max-w-[40ch] items-center gap-1.5 rounded-full border border-risk-high/25 bg-background px-3 py-1 text-xs hover:border-risk-high/50">
                    <span className="truncate">{r.e.analysis.title}</span>
                    <span className="shrink-0 text-risk-high">· {r.missed && formatDate(r.missed.date)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        {/* Documents table */}
        <section aria-labelledby="dash-docs" className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-4">
            <div className="flex items-center gap-2.5">
              <h2 id="dash-docs" className="text-[15px] font-semibold tracking-tight">
                {L.docs}
              </h2>
              <span className="rounded-full border border-border bg-background px-2 text-xs text-muted-foreground tabular-nums">{rows.length}</span>
            </div>
            <label className="relative w-full sm:w-auto">
              <span className="sr-only">{L.search}</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={L.search}
                className="h-9 w-full rounded-lg sm:w-56 border border-border bg-background pr-3 pl-8 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
              />
            </label>
          </div>
          {types.length > 1 && (
            <div className="flex flex-wrap gap-1.5 px-5 pb-4" role="radiogroup" aria-label={L.types}>
              {[["all", L.all, rows.length] as const, ...types.map(([t, n]) => [t, typeLabel(t), n] as const)].map(([id, label, n]) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={type === id}
                  onClick={() => setType(id as DocType | "all")}
                  className={cn(
                    "inline-flex h-7 items-center gap-1.5 rounded-full border px-3 text-xs transition-colors",
                    type === id ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground hover:border-input hover:text-foreground",
                  )}
                >
                  {label} <span className="tabular-nums opacity-70">{n}</span>
                </button>
              ))}
            </div>
          )}
          <ul className="border-t border-border/70 sm:hidden">
            {shown.map((r) => (
              <li key={r.e.id} className="border-b border-border/70 last:border-b-0">
                <Link href={`/report/${r.e.id}`} className="block px-5 py-3.5 active:bg-accent">
                  <span className="flex items-start justify-between gap-3">
                    <span className="min-w-0 font-medium leading-snug">{r.e.analysis.title}</span>
                    <StatusPill r={r} label={L.status[r.status]} />
                  </span>
                  <span className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                    <span>{typeLabel(r.e.analysis.docType)}</span>
                    {r.next && <span className={cn(r.next.days <= 14 && "text-risk-high")}>{formatDate(r.next.date)}</span>}
                    {r.due && <span className="text-foreground tabular-nums">{formatMoney(r.due.amount, r.due.currency)}</span>}
                  </span>
                </Link>
              </li>
            ))}
            {!shown.length && <li className="px-5 py-10 text-center text-sm text-muted-foreground">{L.noMatch}</li>}
          </ul>
          <div className="hidden overflow-x-auto [scrollbar-width:thin] sm:block">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-y border-border/70 text-xs text-muted-foreground">
                  <th scope="col" className="py-2.5 pr-3 pl-5 font-medium">{L.cols.doc}</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">{L.cols.next}</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">{L.cols.due}</th>
                  <th scope="col" className="py-2.5 pr-5 pl-3 font-medium">{L.cols.status}</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr
                    key={r.e.id}
                    onClick={() => router.push(`/report/${r.e.id}`)}
                    className="cursor-pointer border-b border-border/70 transition-colors last:border-b-0 hover:bg-accent"
                  >
                    <td className="py-3.5 pr-3 pl-5">
                      <Link href={`/report/${r.e.id}`} onClick={(ev) => ev.stopPropagation()} className="flex items-start gap-3 outline-none focus-visible:underline">
                        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border border-border bg-background text-muted-foreground">
                          <FileText className="size-4" aria-hidden />
                        </span>
                        <span className="min-w-0">
                          <span className="block max-w-[34ch] truncate font-medium">{r.e.analysis.title}</span>
                          <span className="block text-xs text-muted-foreground">
                            {typeLabel(r.e.analysis.docType)} · {L.savedOn} {new Date(r.e.savedAt).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-GB", { day: "numeric", month: "short" })}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      {r.next ? (
                        <>
                          <span className={cn("block", r.next.days <= 14 && "text-risk-high")}>{formatDate(r.next.date)}</span>
                          <span className="block text-xs text-muted-foreground">{L.inDays(r.next.days)}</span>
                        </>
                      ) : (
                        <span className="text-muted-foreground">–</span>
                      )}
                    </td>
                    <td className="px-3 py-3.5 text-right whitespace-nowrap tabular-nums">
                      {r.due ? formatMoney(r.due.amount, r.due.currency) : <span className="text-muted-foreground">–</span>}
                    </td>
                    <td className="py-3.5 pr-5 pl-3">
                      <StatusPill r={r} label={L.status[r.status]} />
                    </td>
                  </tr>
                ))}
                {!shown.length && (
                  <tr>
                    <td colSpan={4} className="px-5 py-10 text-center text-sm text-muted-foreground">
                      {L.noMatch}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <div className="grid gap-5">
          {/* To do next */}
          <section aria-labelledby="dash-todo" className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex items-center justify-between px-5 pt-5">
              <h2 id="dash-todo" className="text-[15px] font-semibold tracking-tight">{L.todo}</h2>
              <span className="rounded-full border border-border bg-background px-2 text-xs text-muted-foreground tabular-nums">{todos.length}</span>
            </div>
            {todos.length ? (
              <>
                <p className="px-5 pt-1.5 text-[13px] text-muted-foreground">{L.todoIntro}</p>
                <ol className="mt-3 px-5 pb-2">
                  {todos.map(({ x, r }, i) => (
                    <li key={`${r.e.id}-${x.id}`} className="flex gap-3 border-b border-border/70 py-3 last:border-b-0">
                      <span className="grid size-6 shrink-0 place-items-center rounded-full border border-border bg-background text-xs font-medium text-brand">{i + 1}</span>
                      <div className="min-w-0">
                        <p className="text-sm leading-snug">{x.text}</p>
                        <Link href={`/report/${r.e.id}#actions`} className="mt-1 block truncate text-xs text-muted-foreground hover:text-foreground">
                          {r.e.analysis.title}
                          {x.dueDate ? ` · ${formatDate(x.dueDate)}` : ""}
                        </Link>
                      </div>
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <div className="flex flex-col items-center px-5 py-8 text-center">
                <BadgeCheck className="size-8 text-safe" aria-hidden />
                <p className="mt-2 font-medium">{L.allDone}</p>
                <p className="text-sm text-muted-foreground">{L.allDoneSub}</p>
              </div>
            )}
          </section>

          {/* Coming up */}
          <section aria-labelledby="dash-coming" className="overflow-hidden rounded-2xl border border-border bg-card">
            <h2 id="dash-coming" className="px-5 pt-5 text-[15px] font-semibold tracking-tight">{L.coming}</h2>
            {timeline.length ? (
              <ol className="mt-2 px-5 pb-3">
                {timeline.slice(0, 6).map(({ d, r }) => {
                  const days = daysBetween(today, d.date);
                  return (
                    <li key={`${r.e.id}-${d.id}`} className="relative flex gap-3 py-2.5">
                      <span className={cn("mt-1.5 size-2.5 shrink-0 rounded-full border-2", days <= 14 ? "border-risk-high bg-risk-high/15" : "border-brand bg-brand/15")} aria-hidden />
                      <Link href={`/report/${r.e.id}#dates`} className="min-w-0 flex-1 hover:[&>p:first-child]:underline">
                        <p className="truncate text-sm font-medium">{d.label.replace(/ \(.*\)$/, "")}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {formatDate(d.date)} · {r.e.analysis.title}
                        </p>
                      </Link>
                      <span className={cn("shrink-0 text-xs tabular-nums", days <= 14 ? "text-risk-high" : "text-muted-foreground")}>{L.inDays(days)}</span>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="px-5 py-6 text-sm text-muted-foreground">{L.noComing}</p>
            )}
            <Link href="/vault" className="flex items-center justify-between border-t border-border px-5 py-3 text-[13px] font-medium text-brand hover:bg-accent">
              {lang === "hi" ? "सभी दस्तावेज़ देखें" : "See every document"} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </section>
        </div>
      </div>
    </>
  );
}
