"use client";

import { useState } from "react";
import { Check, Quote, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { todayIso, type Analysis, type Evidence } from "@/lib/analysis";
import { understandingQuestions } from "@/lib/understanding";
import { useUiLang } from "@/lib/i18n";

const UC = {
  en: {
    title: "Did we explain it well?",
    sub: "Pick the answer you would give. If something is unclear, that is on us, and we show you the line it comes from.",
    right: "That's right.",
    wrong: "Not quite. It is:",
    show: "Show the line",
    done: "You've got it. You could explain this document to someone else.",
  },
  hi: {
    title: "क्या हमने ठीक से समझाया?",
    sub: "जो जवाब आप देंगे, उसे चुनें। कुछ साफ़ न हो तो कमी हमारी है, और हम वह पंक्ति दिखाएँगे जहाँ से जवाब आया।",
    right: "सही।",
    wrong: "ऐसा नहीं है। सही जवाब:",
    show: "पंक्ति दिखाएँ",
    done: "आप समझ गए। अब आप यह दस्तावेज़ किसी और को भी समझा सकते हैं।",
  },
};

/**
 * Lets the reader say back what the document asks, as nurses do with "teach-back".
 * It checks our explanation, so it keeps no score.
 */
export function UnderstandingCheck({ analysis, onFocusEvidence }: { analysis: Analysis; onFocusEvidence: (e: Evidence) => void }) {
  const lang = useUiLang();
  const L = UC[lang];
  const questions = understandingQuestions(analysis, todayIso(), lang);
  const [picked, setPicked] = useState<Record<string, string>>({});
  if (!questions.length) return null;
  const allRight = questions.every((q) => picked[q.id] === q.answer);

  return (
    <div className="border-t border-border pt-5 print:hidden">
      <h3 className="font-medium">{L.title}</h3>
      <p className="mt-1 max-w-prose text-sm text-muted-foreground text-pretty">{L.sub}</p>
      <div className="mt-4 space-y-5">
        {questions.map((q) => {
          const choice = picked[q.id];
          const right = choice === q.answer;
          return (
            <fieldset key={q.id}>
              <legend className="text-[15px] font-medium">{q.prompt}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {q.options.map((o) => (
                  <button
                    key={o}
                    type="button"
                    aria-pressed={choice === o}
                    onClick={() => setPicked({ ...picked, [q.id]: o })}
                    className={cn(
                      "rounded-lg border border-border bg-background px-3 py-2 text-left text-sm text-pretty hover:bg-muted",
                      choice === o && (right ? "border-safe bg-safe/10" : "border-risk-medium bg-risk-medium/10"),
                    )}
                  >
                    {o}
                  </button>
                ))}
              </div>
              <div aria-live="polite">
                {choice && (
                  <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                    {right ? <Check className="size-4 text-safe" aria-hidden /> : <X className="size-4 text-risk-medium" aria-hidden />}
                    <span>{right ? L.right : `${L.wrong} ${q.answer}`}</span>
                    {!right && q.evidence && (
                      <button type="button" onClick={() => onFocusEvidence(q.evidence!)} className="inline-flex items-center gap-1 underline underline-offset-2">
                        <Quote className="size-3" aria-hidden /> {L.show}
                      </button>
                    )}
                  </p>
                )}
              </div>
            </fieldset>
          );
        })}
      </div>
      <p className="mt-4 text-sm font-medium" aria-live="polite">
        {allRight && L.done}
      </p>
    </div>
  );
}
