"use client";

import { useMemo, useState } from "react";
import { BookOpenText, ExternalLink, LifeBuoy, Phone, Quote } from "lucide-react";
import { TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { findTerms } from "@/lib/glossary";
import { GROUPS, findDenialCodes } from "@/lib/denial-codes";
import { REGION_LABELS, guessRegion, helpFor, type Region } from "@/lib/help";
import type { Evidence } from "@/lib/analysis";
import type { AnalysisSession } from "./workspace";
import { AssistanceCheck } from "./assistance-check";
import type { MsgKey } from "@/lib/i18n";

export const GUIDE_TABS: { value: string; label: MsgKey }[] = [
  { value: "words", label: "tab.words" },
  { value: "help", label: "tab.help" },
];

export function ReportGuide({ session, onFocusEvidence }: { session: AnalysisSession; onFocusEvidence: (e: Evidence) => void }) {
  return (
    <>
      <TabsContent value="words" className="mt-5">
        <WordsPanel session={session} onFocusEvidence={onFocusEvidence} />
      </TabsContent>
      <TabsContent value="help" className="mt-5">
        <HelpPanel session={session} />
      </TabsContent>
    </>
  );
}

export function useTermCount(text: string) {
  return useMemo(() => findTerms(text).length + findDenialCodes(text).length, [text]);
}

function WordsPanel({ session, onFocusEvidence }: { session: AnalysisSession; onFocusEvidence: (e: Evidence) => void }) {
  const terms = useMemo(() => findTerms(session.text), [session.text]);
  const codes = useMemo(() => findDenialCodes(session.text), [session.text]);
  if (!terms.length && !codes.length) {
    return (
      <p className="flex items-center gap-2 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
        <BookOpenText className="size-4" aria-hidden /> No jargon from our glossary appears in this document.
      </p>
    );
  }
  return (
    <div className="space-y-3">
      {codes.length > 0 && (
        <section className="space-y-2">
          <h3 className="font-medium">Insurance codes in this document</h3>
          <ul className="space-y-2">
            {codes.map((c) => (
              <li
                key={c.raw}
                className={cn(
                  "rounded-lg border p-3.5 text-sm",
                  c.group === "CO" ? "border-risk-high/30 bg-risk-high/[0.05]" : "border-border bg-card",
                )}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-mono font-medium">{c.raw}</span>
                  {c.group && <span className="text-xs text-muted-foreground">{GROUPS[c.group].label}</span>}
                </div>
                <p className="mt-1 text-pretty">{c.info.meaning}</p>
                {c.group && <p className="mt-1 text-muted-foreground text-pretty">{GROUPS[c.group].meaning}</p>}
                <p className="mt-1 text-pretty">
                  <span className="font-medium">What to do: </span>
                  {c.info.tip}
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
                  <Quote className="size-3" aria-hidden /> Show in the document
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {terms.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {terms.length} {terms.length === 1 ? "term" : "terms"} in this document, explained in plain words. Click the quote to see where it
          appears.
        </p>
      )}
      <dl className="grid gap-2 sm:grid-cols-2">
        {terms.map((t) => (
          <div key={t.term} className="flex flex-col rounded-lg border border-border bg-card p-3.5">
            <dt className="flex items-baseline justify-between gap-2">
              <span className="font-serif text-lg leading-tight">{t.term}</span>
              {t.occurrences > 1 && <span className="font-mono text-[10px] text-muted-foreground">×{t.occurrences}</span>}
            </dt>
            <dd className="mt-1 flex flex-1 flex-col text-sm text-pretty">
              <span>{t.definition}</span>
              {t.tip && <span className="mt-1.5 text-muted-foreground">Tip: {t.tip}</span>}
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
                <Quote className="size-3 shrink-0" aria-hidden /> Show &ldquo;
                {t.quote}&rdquo; in the document
              </button>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function HelpPanel({ session }: { session: AnalysisSession }) {
  const a = session.analysis;
  const [region, setRegion] = useState<Region>(() => guessRegion(a, session.redactions));
  const items = useMemo(() => helpFor(a, region), [a, region]);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-prose text-sm text-muted-foreground text-pretty">
          Free, official places that handle this kind of problem. Plainly is not connected to any of them and gets nothing for listing them.
        </p>
        <Select value={region} onValueChange={(v) => v && setRegion(v as Region)}>
          <SelectTrigger size="sm" className="w-48" aria-label="Region">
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
          <span className="font-medium">If you already paid or shared details:</span> call your bank or card issuer first using the number
          on the back of your card, then report it below.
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
            <p className="mt-1 text-sm text-pretty">{r.what}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
