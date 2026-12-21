"use client";

import { Loader2, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { retryAi } from "@/lib/client/analyze";
import { LANGUAGES } from "@/lib/analysis/request";
import { useUiLang } from "@/lib/i18n";
import type { AnalysisSession } from "./workspace";

const COPY = {
  en: {
    pending: "The amounts, dates and flags below are ready to use.",
    writing: "AI is now rewriting the explanation in plainer words. It will swap in by itself.",
    translating: (l: string) => `AI is now writing the explanation in ${l}. It will swap in by itself.`,
    failed: "The AI explanation isn't available right now. This report comes from the built-in rules, which found every amount, date and flag below.",
    retry: "Try AI again",
    done: "The explanation has been updated.",
  },
  hi: {
    pending: "नीचे दी गई रकमें, तारीखें और चेतावनियाँ तैयार हैं।",
    writing: "AI अब इसे और आसान शब्दों में लिख रहा है। यह अपने आप बदल जाएगा।",
    translating: (l: string) => `AI अब इसे ${l} में लिख रहा है। यह अपने आप बदल जाएगा।`,
    failed: "AI की व्याख्या अभी उपलब्ध नहीं है। यह रिपोर्ट अपने नियम-इंजन से बनी है, जिसने नीचे की हर रकम, तारीख और चेतावनी ढूँढी है।",
    retry: "AI से फिर कोशिश करें",
    done: "व्याख्या अपडेट हो गई है।",
  },
};

/** Says what is ready and what is still being written while a report's AI version is on its way. */
export function AiStatus({ session, reportId }: { session: AnalysisSession; reportId?: string }) {
  const c = COPY[useUiLang()];
  const lang = LANGUAGES.find((l) => l.code === session.options.language);
  const pending = Boolean(session.pendingAi);
  return (
    <div role="status" aria-live="polite">
      {pending && (
        <p className="flex items-start gap-3 rounded-xl border border-brand/25 bg-brand/[0.06] px-4 py-3 text-sm">
          <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-brand motion-reduce:animate-none" aria-hidden />
          <span className="text-pretty">
            <span className="font-medium">{c.pending}</span> {lang && lang.code !== "en" ? c.translating(lang.label) : c.writing}
          </span>
        </p>
      )}
      {!pending && session.aiFailed && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-sm">
          <p className="min-w-0 flex-1 basis-64 text-pretty">{c.failed}</p>
          {reportId && (
            <Button variant="outline" size="sm" onClick={() => retryAi(reportId)}>
              <RotateCw aria-hidden /> {c.retry}
            </Button>
          )}
        </div>
      )}
      {!pending && !session.aiFailed && session.analysis.sources.includes("ai") && <span className="sr-only">{c.done}</span>}
    </div>
  );
}
