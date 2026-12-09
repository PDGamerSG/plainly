"use client";

import { useMemo, useState } from "react";
import { BookOpenText, ExternalLink, LifeBuoy, Phone, Quote } from "lucide-react";
import { ReportSection } from "./report-section";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { findTerms } from "@/lib/glossary";
import { GROUPS, findDenialCodes } from "@/lib/denial-codes";
import { REGION_LABELS, guessRegion, helpFor, type Region } from "@/lib/help";
import type { Evidence } from "@/lib/analysis";
import type { AnalysisSession } from "./workspace";
import { AssistanceCheck } from "./assistance-check";
import { useUiLang, type MsgKey } from "@/lib/i18n";
import { useAutoTranslate } from "@/lib/client/auto-translate";
import { useStatus } from "./report-extras";

const GUIDE_COPY = {
  en: {
    noTerms: "No jargon from our glossary appears in this document.",
    codes: "Insurance codes in this document",
    whatToDo: "What to do:",
    showInDoc: "Show in the document",
    termsIntro: (n: number) => `${n} ${n === 1 ? "term" : "terms"} in this document, explained in plain words. Click the quote to see where it appears.`,
    tip: "Tip:",
    showQuote: (q: string) => `Show “${q}” in the document`,
    helpIntro: "Free, official places that handle this kind of problem. Plainly is not connected to any of them and gets nothing for listing them.",
    region: "Region",
    paidTitle: "If you already paid or shared details:",
    paidBody: "call your bank or card issuer first using the number on the back of your card, then report it below.",
  },
  hi: {
    noTerms: "इस दस्तावेज़ में हमारी शब्दावली का कोई कठिन शब्द नहीं मिला।",
    codes: "इस दस्तावेज़ में बीमा कोड",
    whatToDo: "क्या करें:",
    showInDoc: "दस्तावेज़ में दिखाएँ",
    termsIntro: (n: number) => `इस दस्तावेज़ के ${n} कठिन शब्द, आसान भाषा में। उद्धरण पर क्लिक करके देखें कि यह कहाँ लिखा है।`,
    tip: "सुझाव:",
    showQuote: (q: string) => `दस्तावेज़ में “${q}” दिखाएँ`,
    helpIntro: "इस तरह की समस्या सुलझाने वाली मुफ़्त और आधिकारिक जगहें। Plainly इनमें से किसी से जुड़ा नहीं है और इन्हें दिखाने के बदले कुछ नहीं लेता।",
    region: "क्षेत्र",
    paidTitle: "अगर आप पैसे भेज चुके हैं या जानकारी दे चुके हैं:",
    paidBody: "सबसे पहले अपने कार्ड के पीछे लिखे नंबर पर बैंक को फ़ोन करें, फिर नीचे दी गई जगह पर शिकायत करें।",
  },
};

export const GUIDE_TABS: { value: string; label: MsgKey }[] = [
  { value: "words", label: "tab.words" },
  { value: "help", label: "tab.help" },
];

export function WordsSection({ session, onFocusEvidence, title, count }: { session: AnalysisSession; onFocusEvidence: (e: Evidence) => void; title: string; count: number }) {
  return (
    <ReportSection id="words" title={title} icon={BookOpenText} count={count}>
      <WordsPanel session={session} onFocusEvidence={onFocusEvidence} />
    </ReportSection>
  );
}

export function HelpSection({ session, title }: { session: AnalysisSession; title: string }) {
  return (
    <ReportSection id="help" title={title} icon={LifeBuoy}>
      <HelpPanel session={session} />
    </ReportSection>
  );
}

export function useTermCount(text: string) {
  return useMemo(() => findTerms(text).length + findDenialCodes(text).length, [text]);
}

function WordsPanel({ session, onFocusEvidence }: { session: AnalysisSession; onFocusEvidence: (e: Evidence) => void }) {
  const L = GUIDE_COPY[useUiLang()];
  const terms = useMemo(() => findTerms(session.text), [session.text]);
  const codes = useMemo(() => findDenialCodes(session.text), [session.text]);
  const status = useStatus();
  const lang = useUiLang();
  // Definitions are written in English; with a Hindi interface and Sarvam connected they are translated in one call.
  const source = useMemo(
    () => [
      ...codes.flatMap((c) => [c.info.meaning, c.group ? GROUPS[c.group].meaning : "", c.info.tip, c.group ? GROUPS[c.group].label : ""]),
      ...terms.flatMap((t) => [t.definition, t.tip ?? ""]),
    ],
    [codes, terms],
  );
  const shown = useAutoTranslate(source.map((x) => x || "-"), lang === "hi" && Boolean(status?.sarvam));
  const tr = (i: number) => (source[i] ? shown[i] : "");
  if (!terms.length && !codes.length) {
    return (
      <p className="flex items-center gap-2 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
        <BookOpenText className="size-4" aria-hidden /> {L.noTerms}
      </p>
    );
  }
  return (
    <div className="space-y-3">
      {codes.length > 0 && (
        <section className="space-y-2">
          <h3 className="font-medium">{L.codes}</h3>
          <ul className="space-y-2">
            {codes.map((c, ci) => (
              <li
                key={c.raw}
                className={cn(
                  "rounded-lg border p-3.5 text-sm",
                  c.group === "CO" ? "border-risk-high/30 bg-risk-high/[0.05]" : "border-border bg-card",
                )}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-mono font-medium">{c.raw}</span>
                  {c.group && <span className="text-xs text-muted-foreground">{tr(ci * 4 + 3)}</span>}
                </div>
                <p className="mt-1 text-pretty">{tr(ci * 4)}</p>
                {c.group && <p className="mt-1 text-muted-foreground text-pretty">{tr(ci * 4 + 1)}</p>}
                <p className="mt-1 text-pretty">
                  <span className="font-medium">{L.whatToDo} </span>
                  {tr(ci * 4 + 2)}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onFocusEvidence({
                      quote: c.raw,
                      start: c.start,
                      end: c.end,
                    })
                  }
                  className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                >
                  <Quote className="size-3" aria-hidden /> {L.showInDoc}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {terms.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {L.termsIntro(terms.length)}
        </p>
      )}
      <dl className="grid gap-2 sm:grid-cols-2">
        {terms.map((t, ti) => (
          <div key={t.term} className="flex flex-col rounded-lg border border-border bg-card p-3.5">
            <dt className="flex items-baseline justify-between gap-2">
              <span className="font-serif text-lg leading-tight">{t.term}</span>
              {t.occurrences > 1 && <span className="font-mono text-[10px] text-muted-foreground">×{t.occurrences}</span>}
            </dt>
            <dd className="mt-1 flex flex-1 flex-col text-sm text-pretty">
              <span>{tr(codes.length * 4 + ti * 2)}</span>
              {t.tip && (
                <span className="mt-1.5 text-muted-foreground">
                  {L.tip} {tr(codes.length * 4 + ti * 2 + 1)}
                </span>
              )}
              <button
                type="button"
                onClick={() =>
                  onFocusEvidence({
                    quote: t.quote,
                    start: t.start,
                    end: t.end,
                  })
                }
                className="mt-auto flex items-center gap-1.5 pt-2.5 text-left text-xs text-muted-foreground hover:text-foreground"
              >
                <Quote className="size-3 shrink-0" aria-hidden /> {L.showQuote(t.quote)}
              </button>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function HelpPanel({ session }: { session: AnalysisSession }) {
  const L = GUIDE_COPY[useUiLang()];
  const a = session.analysis;
  const [region, setRegion] = useState<Region>(() => guessRegion(a, session.redactions));
  const items = useMemo(() => helpFor(a, region), [a, region]);
  const status = useStatus();
  const lang = useUiLang();
  const whats = useAutoTranslate(
    items.map((r) => r.what),
    lang === "hi" && Boolean(status?.sarvam),
  );
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-prose text-sm text-muted-foreground text-pretty">
          {L.helpIntro}
        </p>
        <Select value={region} onValueChange={(v) => v && setRegion(v as Region)}>
          <SelectTrigger size="sm" className="w-48" aria-label={L.region}>
            <SelectValue>{(v: Region) => REGION_LABELS[v]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(REGION_LABELS) as Region[]).map((r) => (
              <SelectItem key={r} value={r}>
                {REGION_LABELS[r]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {region === "us" && a.docType === "medical_bill" && <AssistanceCheck />}
      {a.scam.verdict === "likely_scam" && (
        <p className="rounded-lg border border-risk-high/30 bg-risk-high/[0.06] p-3.5 text-sm text-pretty">
          <span className="font-medium">{L.paidTitle}</span> {L.paidBody}
        </p>
      )}
      <ul className="space-y-2">
        {items.map((r, i) => (
          <li key={r.url} className={cn("rounded-lg border border-border bg-card p-3.5", i === 0 && "border-primary/30")}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <a
                href={r.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 font-medium text-primary underline-offset-2 hover:underline"
              >
                <LifeBuoy className="size-4" aria-hidden /> {r.name}
                <ExternalLink className="size-3" aria-hidden />
              </a>
              {r.phone && (
                <a
                  href={`tel:${r.phone.replace(/[^\d+]/g, "")}`}
                  className="flex items-center gap-1 font-mono text-xs text-muted-foreground"
                >
                  <Phone className="size-3" aria-hidden /> {r.phone}
                </a>
              )}
            </div>
            <p className="mt-1 text-sm text-pretty">{whats[i] ?? r.what}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
