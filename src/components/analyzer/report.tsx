"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  CalendarDays,
  EyeOff,
  ListChecks,
  BookmarkPlus,
  CalendarPlus,
  CheckCircle2,
  CircleHelp,
  Copy,
  Info,
  Printer,
  Download,
  Quote,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  REDACTION_LABELS,
  daysBetween,
  formatMoney,
  summarizeRedactions,
  todayIso,
  type Evidence,
  type Severity,
} from "@/lib/analysis";
import { formatDate } from "@/lib/analysis/extract";
import { buildIcs, downloadFile, googleCalendarUrl } from "@/lib/ics";
import { reportToMarkdown } from "@/lib/report-markdown";
import { DocTracking } from "./doc-tracking";
import { saveToVault, useVault } from "@/lib/client/vault";
import { withVaultToast } from "@/lib/client/vault-toast";
import { reportToText } from "@/lib/share";
import type { AnalysisSession } from "./workspace";
import { AiStatus } from "./ai-status";
import { ScamMeter } from "./scam-meter";
import { AskSection, LetterSection, MathSection } from "./report-extras";
import { HelpSection, WordsSection, useTermCount } from "./report-guide";
import { ReportSection, SectionNav, type NavItem } from "./report-section";
import { AtAGlance, Checklist } from "./report-overview";
import { DateTimeline, MoneyBreakdown, ReadabilityNote } from "./report-visuals";
import { CallSection } from "./call-section";
import { IndicBar } from "./indic-bar";
import { CommunityPanel } from "./community-panel";
import { OnePageSheet } from "./one-page-sheet";
import { StopPanel } from "./stop-panel";
import { UnderstandingCheck } from "./understanding-check";
import { TrustedCheck } from "./trusted-check";
import { DOC_TYPE_HI, FACT_HI, localDates } from "@/lib/hindi";
import { useT, useUiLang, type MsgKey } from "@/lib/i18n";

interface Props {
  session: AnalysisSession;
  onReset: () => void;
  onFocusEvidence: (e: Evidence) => void;
  activeEvidence: Evidence | null;
  /** Label for the back button. */
  resetLabel?: string;
  /** Opened from the vault: already saved. */
  fromVault?: boolean;
  /** Id of the report page, used to remember ticked to-do items. */
  reportId?: string;
}

const SEV_STYLE: Record<Severity, string> = {
  high: "border-risk-high/30 bg-risk-high/[0.06]",
  medium: "border-risk-medium/30 bg-risk-medium/[0.06]",
  low: "border-border bg-card",
};
const SEV_TEXT: Record<Severity, string> = {
  high: "text-risk-high",
  medium: "text-risk-medium",
  low: "text-risk-low",
};
const SEV_LABEL: Record<Severity, MsgKey> = { high: "sev.high", medium: "sev.medium", low: "sev.low" };

/** Section list for a report, shared by the in-page section bar and the sidebar. */
export function useReportNav(session: AnalysisSession): NavItem[] {
  const t = useT();
  const lang = useUiLang();
  const a = session.analysis;
  const termCount = useTermCount(session.text);
  return useMemo(
    () => [
      { id: "actions", label: t("tab.actions"), count: a.actions.length },
      { id: "flags", label: t("tab.flags"), count: a.risks.length, alert: a.risks.some((r) => r.severity === "high") },
      { id: "dates", label: t("tab.dates"), count: a.deadlines.length },
      { id: "money", label: t("tab.money"), count: a.money.length },
      { id: "scam", label: t("tab.scam"), alert: a.scam.verdict !== "likely_safe" },
      { id: "math", label: t("tab.math") },
      { id: "words", label: t("tab.words"), count: termCount },
      { id: "help", label: t("tab.help") },
      { id: "letter", label: t("tab.letter") },
      { id: "call", label: lang === "hi" ? "फ़ोन स्क्रिप्ट" : "Call script" },
      { id: "ask", label: t("tab.ask") },
      { id: "privacy", label: t("tab.privacy") },
    ],
    [t, a, termCount, lang],
  );
}

/** Toolbar labels: shown when the report column is wide, otherwise the buttons are icons with a title. */
const LBL = "sr-only @3xl:not-sr-only";

export function Report({ session, onReset, onFocusEvidence, activeEvidence, resetLabel, fromVault, reportId }: Props) {
  const lang = useUiLang();
  const t = useT();
  const { analysis: a } = session;
  const [savedHere, setSaved] = useState(Boolean(fromVault));
  const inVault = useVault().some((e) => e.id === reportId);
  const saved = savedHere || inVault;
  const [speaking, setSpeaking] = useState(false);
  const scamFirst = a.scam.verdict === "likely_scam";
  const today = todayIso();
  const termCount = useTermCount(session.text);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  const counts = useMemo(
    () => ({
      actions: a.actions.length,
      dates: a.deadlines.length,
      money: a.money.length,
      flags: a.risks.length,
      scam: a.scam.signals.length,
    }),
    [a],
  );

  const navItems = useReportNav(session);

  const exportCalendar = () => {
    if (!a.deadlines.length) return toast.info(t("toast.noDates"));
    downloadFile(
      "plainly-deadlines.ics",
      buildIcs(a.deadlines.map((d) => ({ deadline: d, docTitle: a.title }))),
      "text/calendar",
    );
    toast.success(t("toast.calendar"));
  };

  const readAloud = () => {
    const synth = window.speechSynthesis;
    if (!synth) return toast.error(t("toast.noSpeech"));
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(`${a.bottomLine} ${a.summary}`);
    u.lang = a.language || "en";
    u.rate = 0.95;
    u.onend = () => setSpeaking(false);
    synth.speak(u);
    setSpeaking(true);
  };

  const share = async () => {
    const text = reportToText(a);
    if (navigator.share) {
      try {
        await navigator.share({ title: a.title, text });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    await navigator.clipboard.writeText(text);
    toast.success(t("toast.copiedSummary"));
  };

  const save = () => {
    if (!withVaultToast(() => saveToVault({ analysis: a, text: session.text, fileName: session.fileName, id: reportId }))) return;
    setSaved(true);
    toast.success(t("toast.saved"));
  };

  return (
    <section className="@container min-w-0 space-y-6" aria-label="Analysis">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Button variant="ghost" size="sm" onClick={onReset}>
          <ArrowLeft aria-hidden /> {resetLabel ?? t("r.new")}
        </Button>
        <div className="flex flex-wrap gap-1.5">
          <Button variant="outline" size="sm" onClick={readAloud} aria-pressed={speaking} title={speaking ? t("r.stop") : t("r.listen")}>
            {speaking ? <VolumeX aria-hidden /> : <Volume2 aria-hidden />} <span className={LBL}>{speaking ? t("r.stop") : t("r.listen")}</span>
          </Button>
          <Button variant="outline" size="sm" onClick={exportCalendar} title={t("r.calendar")}>
            <CalendarPlus aria-hidden /> <span className={LBL}>{t("r.calendar")}</span>
          </Button>
          <TrustedCheck analysis={a} />
          <Button variant="outline" size="sm" onClick={share} title={t("r.share")}>
            <Share2 aria-hidden /> <span className={LBL}>{t("r.share")}</span>
          </Button>
          <OnePageSheet analysis={a} />
          <Button variant="outline" size="sm" onClick={() => window.print()} title={t("r.print")}>
            <Printer aria-hidden /> <span className={LBL}>{t("r.print")}</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            title={t("r.download")}
            onClick={() => {
              const name = a.title.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 60).toLowerCase() || "report";
              downloadFile(
                `plainly-${name}.md`,
                reportToMarkdown(a, { fileName: session.fileName, generatedOn: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) }),
                "text/markdown",
              );
              toast.success(t("toast.downloaded"));
            }}
          >
            <Download aria-hidden /> <span className={LBL}>{t("r.download")}</span>
          </Button>
          <Button size="sm" onClick={save} disabled={saved}>
            <BookmarkPlus aria-hidden /> {saved ? t("r.saved") : t("r.save")}
          </Button>
        </div>
      </div>

      {/* Headline */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{lang === "hi" ? DOC_TYPE_HI[a.docType] : a.facts.find((f) => f.label === "Type")?.value}</Badge>
          {a.sources.includes("ai") ? (
            <Badge variant="outline" className="gap-1" title={a.model}>
              <Sparkles className="size-3" aria-hidden /> {t("r.aiAndRules")}
            </Badge>
          ) : (
            <Badge variant="outline">{t("r.rulesEngine")}</Badge>
          )}
          <span className="text-xs text-muted-foreground">{a.stats.readingMinutes} {t("r.minSaved")}</span>
        </div>
        <AiStatus session={session} reportId={fromVault ? undefined : reportId} />
        <h1 className="font-display text-3xl leading-tight tracking-tight text-balance sm:text-4xl">{a.title}</h1>
        <div
          className={cn(
            "rounded-xl border p-4 sm:p-5",
            scamFirst ? "border-risk-high/40 bg-risk-high/[0.07]" : "border-border bg-card",
          )}
        >
          <p className="flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {scamFirst ? <ShieldAlert className="size-3.5 text-risk-high" /> : <CheckCircle2 className="size-3.5 text-brand" />}
            {t("r.bottom")}
          </p>
          <p className="mt-1.5 font-display text-xl leading-snug text-pretty sm:text-2xl">{a.bottomLine}</p>
        </div>
        {scamFirst && <StopPanel analysis={a} />}
        <AtAGlance a={a} />
        {reportId && <DocTracking id={reportId} />}
        <ReadabilityNote text={session.text} summary={a.summary} />
        <p className="text-[15px] leading-relaxed text-pretty">{a.summary}</p>
        <IndicBar analysis={a} initial={session.options.language} />
        <dl className="flex flex-wrap gap-px overflow-hidden rounded-xl border border-border bg-border">
          {a.facts
            .filter((f) => !["Type", "Amount due", "Next date"].includes(f.label))
            .map((f) => (
              <div key={f.label} className="min-w-[10rem] flex-1 bg-card px-4 py-3">
                <dt className="text-xs text-muted-foreground">{lang === "hi" ? (FACT_HI[f.label] ?? f.label) : f.label}</dt>
                <dd className="mt-0.5 truncate font-medium" title={f.value}>
                  {localDates(f.value, lang)}
                </dd>
              </div>
            ))}
        </dl>
      </header>

      <SectionNav items={navItems} className="lg:hidden" />

      <div className="space-y-6">
        {/* To do */}
        <ReportSection id="actions" title={t("tab.actions")} icon={ListChecks} count={counts.actions}>
          <div className="space-y-6">
          <Checklist actions={a.actions} storeKey={reportId ?? a.title} />
          {a.questions.length > 0 && (
            <div>
              <h3 className="flex items-center gap-2 font-medium">
                <CircleHelp className="size-4 text-brand" aria-hidden /> {t("r.questions")}
              </h3>
              <ul className="mt-2 space-y-1.5">
                {a.questions.map((q) => (
                  <li key={q} className="group flex items-start justify-between gap-3 rounded-md px-2 py-1.5 hover:bg-muted/60">
                    <span>&ldquo;{q}&rdquo;</span>
                    <button
                      className="shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 [@media(hover:none)]:opacity-100"
                      onClick={() => {
                        navigator.clipboard.writeText(q);
                        toast.success(t("toast.copied"));
                      }}
                      aria-label={t("r.copyQuestion")}
                    >
                      <Copy className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <UnderstandingCheck analysis={a} onFocusEvidence={onFocusEvidence} />
          </div>
        </ReportSection>

        {/* Flags */}
        <ReportSection id="flags" title={t("tab.flags")} icon={AlertTriangle} count={counts.flags} tone={a.risks.some((r) => r.severity === "high") ? "alert" : undefined}>
          <div className="space-y-3">
          {a.risks.length === 0 && <Empty icon={ShieldCheck} text={t("r.noRisks")} />}
          {a.risks.map((r) => (
            <article key={r.id} className={cn("rounded-lg border p-4", SEV_STYLE[r.severity])}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-medium">
                  <AlertTriangle className={cn("size-4", SEV_TEXT[r.severity])} aria-hidden /> {r.title}
                </h3>
                <span className={cn("text-xs font-medium", SEV_TEXT[r.severity])}>{t(SEV_LABEL[r.severity])}</span>
              </div>
              <p className="mt-1.5 text-sm text-pretty">{r.explanation}</p>
              {r.suggestion && (
                <p className="mt-1.5 text-sm text-muted-foreground text-pretty">
                  <span className="font-medium text-foreground">{t("r.whatToDo")} </span>
                  {r.suggestion}
                </p>
              )}
              <EvidenceButton e={r.evidence} onFocus={onFocusEvidence} active={activeEvidence} />
            </article>
          ))}
          </div>
        </ReportSection>

        {/* Dates */}
        <ReportSection id="dates" title={t("tab.dates")} icon={CalendarDays} count={counts.dates}>
          <div className="space-y-3">
          <DateTimeline a={a} />
          {a.deadlines.length === 0 && <Empty icon={Info} text={t("r.noDates")} />}
          {a.deadlines.length > 0 && (
            <ol className="relative space-y-3 border-l border-border pl-5">
              {a.deadlines.map((d) => {
                const days = daysBetween(today, d.date);
                return (
                  <li key={d.id} className="relative">
                    <span
                      className={cn(
                        "absolute top-1.5 -left-[25px] size-2.5 rounded-full ring-4 ring-background",
                        d.severity === "high" ? "bg-risk-high" : d.severity === "medium" ? "bg-risk-medium" : "bg-risk-low",
                      )}
                    />
                    <div className="rounded-lg border border-border bg-card p-3.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="font-medium">{localDates(formatDate(d.date), lang)}</p>
                        <p className={cn("text-xs", days < 0 ? "text-muted-foreground" : days <= 14 ? "text-risk-high" : "text-muted-foreground")}>
                          {dueIn(d.date, today, lang)}
                        </p>
                      </div>
                      <p className="text-sm">{d.label}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <EvidenceButton e={d.evidence} onFocus={onFocusEvidence} active={activeEvidence} inline />
                        <a
                          className="text-xs text-brand underline-offset-2 hover:underline"
                          href={googleCalendarUrl(d, a.title)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {t("r.gcal")}
                        </a>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          </div>
        </ReportSection>

        {/* Money */}
        <ReportSection id="money" title={t("tab.money")} icon={Banknote} count={counts.money}>
          <div>
          <MoneyBreakdown a={a} />
          {a.money.length === 0 ? (
            <Empty icon={Info} text={t("r.noMoney")} />
          ) : (
            <MoneyTable session={session} onFocus={onFocusEvidence} />
          )}
          </div>
        </ReportSection>

        {/* Scam */}
        <ReportSection id="scam" title={t("tab.scam")} icon={ShieldAlert} tone={a.scam.verdict !== "likely_safe" ? "alert" : undefined}>
          <div className="space-y-4">
          <ScamMeter score={a.scam.score} verdict={a.scam.verdict} />
          <CommunityPanel session={session} />
          {a.scam.signals.length === 0 ? (
            <Empty icon={ShieldCheck} text={t("r.noScam")} />
          ) : (
            <ul className="space-y-2">
              {a.scam.signals.map((s) => (
                <li key={s.id} className="rounded-lg border border-border bg-card p-3.5">
                  <p className="flex items-center gap-2 font-medium">
                    <ShieldAlert className="size-4 text-risk-high" aria-hidden /> {s.title}
                  </p>
                  <EvidenceButton e={s.evidence} onFocus={onFocusEvidence} active={activeEvidence} />
                </li>
              ))}
            </ul>
          )}
          </div>
        </ReportSection>

        <MathSection session={session} />
        <WordsSection session={session} onFocusEvidence={onFocusEvidence} title={t("tab.words")} count={termCount} />
        <HelpSection session={session} title={t("tab.help")} />
        <LetterSection session={session} />
        <CallSection analysis={a} storeKey={reportId ?? a.title} />
        <AskSection session={session} />

        {/* Privacy */}
        <ReportSection id="privacy" title={t("tab.privacy")} icon={EyeOff} count={session.redactions.length}>
          <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            {t("r.privacyNote")}
          </p>
          {session.redactions.length === 0 ? (
            <Empty icon={ShieldCheck} text={t("r.noPii")} />
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border bg-card">
              {summarizeRedactions(session.redactions).map((r) => (
                <li key={r.type} className="flex items-center justify-between px-4 py-2.5 text-sm">
                  <span>{REDACTION_LABELS[r.type]}</span>
                  <span className="font-mono text-muted-foreground">×{r.count}</span>
                </li>
              ))}
            </ul>
          )}
          </div>
        </ReportSection>
      </div>

      <p className="border-t border-border pt-4 text-xs text-muted-foreground">
        {t("r.disclaimer")}
      </p>
    </section>
  );
}

function MoneyTable({ session, onFocus }: { session: AnalysisSession; onFocus: (e: Evidence) => void }) {
  const t = useT();
  const items = session.analysis.money;
  const kinds: Record<string, string> = useUiLang() === "hi" ? { due: "देय", charge: "शुल्क", credit: "छूट", fee: "फ़ीस", rate: "दर", limit: "सीमा", other: "रकम" } : {
    due: "Due",
    charge: "Charge",
    credit: "Credit",
    fee: "Fee",
    rate: "Rate",
    limit: "Limit",
    other: "Amount",
  };
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
          <tr>
            <th className="px-3 py-2 font-medium">{t("r.colWhat")}</th>
            <th className="px-3 py-2 font-medium">{t("r.colType")}</th>
            <th className="px-3 py-2 text-right font-medium">{t("r.colAmount")}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border bg-card">
          {items.map((m) => (
            <tr key={m.id} className="cursor-pointer hover:bg-muted/40" onClick={() => onFocus(m.evidence)}>
              <td className="w-full max-w-0 px-3 py-2">
                <button
                  type="button"
                  onClick={(ev) => {
                    ev.stopPropagation();
                    onFocus(m.evidence);
                  }}
                  title={`${m.label} · ${t("r.showInDoc")}`}
                  className="block w-full cursor-pointer truncate text-left"
                >
                  {m.label}
                </button>
              </td>
              <td className="px-3 py-2">
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 text-xs",
                    m.kind === "due" && "bg-brand/15 text-brand",
                    m.kind === "fee" && "bg-risk-medium/15 text-risk-medium",
                    m.kind === "credit" && "bg-safe/15 text-safe",
                    !["due", "fee", "credit"].includes(m.kind) && "bg-muted text-muted-foreground",
                  )}
                >
                  {kinds[m.kind]}
                </span>
              </td>
              <td className={cn("px-3 py-2 text-right font-mono tabular-nums", m.amount < 0 && "text-safe")}>
                {m.currency === "%" ? `${m.amount}%` : formatMoney(m.amount, m.currency)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EvidenceButton({
  e,
  onFocus,
  active,
  inline,
}: {
  e: Evidence;
  onFocus: (e: Evidence) => void;
  active: Evidence | null;
  inline?: boolean;
}) {
  const t = useT();
  const isActive = active?.start === e.start && active?.end === e.end;
  return (
    <button
      type="button"
      onClick={() => onFocus(e)}
      className={cn(
        "group flex max-w-full items-start gap-1.5 text-left text-xs text-muted-foreground hover:text-foreground",
        !inline && "mt-2.5 w-full rounded-md border border-dashed border-border px-2.5 py-1.5",
        isActive && "border-foreground/40 text-foreground",
      )}
      title={t("r.showInDoc")}
    >
      <Quote className="mt-0.5 size-3 shrink-0" aria-hidden />
      <span className={cn(inline ? "line-clamp-1" : "line-clamp-2")}>{e.quote}</span>
    </button>
  );
}


function Empty({ icon: Icon, text }: { icon: typeof Info; text: string }) {
  return (
    <p className="flex items-center gap-2 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
      <Icon className="size-4" aria-hidden /> {text}
    </p>
  );
}

function dueIn(date: string, today: string, lang: "en" | "hi"): string {
  const d = daysBetween(today, date);
  if (lang === "hi") return d === 0 ? "आज" : d === 1 ? "कल" : d > 0 ? `${d} दिन में` : `${-d} दिन पहले`;
  if (d === 0) return "Today";
  if (d === 1) return "Tomorrow";
  if (d > 1) return `In ${d} days`;
  if (d === -1) return "Yesterday";
  return `${-d} days ago`;
}
