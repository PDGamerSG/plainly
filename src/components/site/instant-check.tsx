"use client";

import { useDeferredValue, useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, ShieldAlert, ShieldCheck, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { analyzeWithRules, redact } from "@/lib/analysis";
import { DRILL } from "@/lib/drill";
import { analyzeOnDevice, finishReport } from "@/lib/client/analyze";
import { saveReport } from "@/lib/client/report-store";
import { useUiLang } from "@/lib/i18n";

const MAX = 6000;
const MIN = 20;

const COPY = {
  en: {
    title: "Got a message that feels off?",
    label: "Message to check",
    placeholder: "Paste the text or email here",
    try: "Or try one:",
    examples: { toll: "Toll text", kyc: "Bank text", otp: "Real bank code" } as Record<string, string>,
    verdict: { likely_scam: "Likely a scam", be_careful: "Be careful", likely_safe: "No scam signs found" },
    next: {
      likely_scam: "Don't reply, pay or open the link.",
      be_careful: "Check with the sender on a number you already have.",
      likely_safe: "Still check that you know the sender.",
    },
    waiting: "The answer appears here as you type.",
    device: "Checked in your browser. Nothing is sent.",
    full: "Full report",
  },
  hi: {
    title: "कोई मैसेज अजीब लग रहा है?",
    label: "जाँचने के लिए मैसेज",
    placeholder: "मैसेज या ईमेल यहाँ पेस्ट करें",
    try: "या इनमें से देखें:",
    examples: { toll: "टोल का मैसेज", kyc: "बैंक का मैसेज", otp: "असली बैंक कोड" } as Record<string, string>,
    verdict: { likely_scam: "शायद धोखा है", be_careful: "सावधान रहें", likely_safe: "धोखे के संकेत नहीं मिले" },
    next: {
      likely_scam: "जवाब न दें, पैसे न भेजें, लिंक न खोलें।",
      be_careful: "जो नंबर पहले से आपके पास है, उस पर भेजने वाले से पूछें।",
      likely_safe: "फिर भी देख लें कि भेजने वाले को आप जानते हैं।",
    },
    waiting: "लिखते ही जवाब यहाँ दिखेगा।",
    device: "आपके ब्राउज़र में ही जाँचा गया। कुछ भेजा नहीं जाता।",
    full: "पूरी रिपोर्ट",
  },
};

const EXAMPLES = ["toll", "kyc", "otp"].map((id) => DRILL.find((d) => d.id === id)!);
const TONE = {
  likely_scam: { icon: ShieldAlert, text: "text-risk-high", bar: "bg-risk-high" },
  be_careful: { icon: TriangleAlert, text: "text-risk-medium", bar: "bg-risk-medium" },
  likely_safe: { icon: ShieldCheck, text: "text-safe", bar: "bg-safe" },
};

const noop = () => () => {};

/** The scam check itself, on the landing page. It starts with an example so the answer is visible at once. */
export function InstantCheck() {
  const lang = useUiLang();
  const c = COPY[lang];
  const router = useRouter();
  const [text, setText] = useState(EXAMPLES[0].text);
  const deferred = useDeferredValue(text);
  // The rules read today's date, so they run in the browser only, never while prerendering.
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const scam = useMemo(
    () => (hydrated && deferred.trim().length >= MIN ? analyzeWithRules(redact(deferred).text).scam : null),
    [hydrated, deferred],
  );
  const tone = scam && TONE[scam.verdict];

  const openReport = () => {
    const id = saveReport(analyzeOnDevice(text, { language: lang, readingLevel: "standard", useAi: true }));
    void finishReport(id);
    router.push(`/report/${id}`);
  };

  return (
    <div className="flex flex-col rounded-2xl border border-border bg-card p-4 shadow-[0_1px_2px_rgb(0_0_0/4%),0_24px_48px_-28px_rgb(24_24_27/22%)] sm:p-5">
      <h2 className="font-medium">{c.title}</h2>
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, MAX))}
        onFocus={(e) => EXAMPLES.some((x) => x.text === text) && e.currentTarget.select()}
        aria-label={c.label}
        placeholder={c.placeholder}
        spellCheck={false}
        className="mt-3 h-32 resize-none bg-background text-[15px] leading-relaxed field-sizing-fixed md:text-[15px]"
      />
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-sm">
        <span className="text-muted-foreground">{c.try}</span>
        {EXAMPLES.map((x) => (
          <Button key={x.id} variant="outline" size="sm" aria-pressed={text === x.text} className="aria-pressed:border-foreground/50 aria-pressed:text-foreground" onClick={() => setText(x.text)}>
            {c.examples[x.id]}
          </Button>
        ))}
      </div>

      <div className="mt-4 min-h-44 border-t border-border pt-4" aria-live="polite">
        {scam && tone ? (
          <>
            <div className="flex items-baseline justify-between gap-3">
              <p className={cn("flex items-center gap-2 text-lg font-medium", tone.text)}>
                <tone.icon className="size-5 self-center" aria-hidden /> {c.verdict[scam.verdict]}
              </p>
              <span className="text-sm text-muted-foreground tabular-nums">{scam.score}/100</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div className={cn("h-full w-full origin-left rounded-full transition-transform duration-300 ease-out", tone.bar)} style={{ transform: `scaleX(${Math.max(scam.score, 2) / 100})` }} />
            </div>
            <p className="mt-3 text-[15px]">{c.next[scam.verdict]}</p>
            <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
              {scam.signals.slice(0, 3).map((s) => (
                <li key={s.id} className="flex gap-2">
                  <span className={cn("mt-2 size-1.5 shrink-0 rounded-full", tone.bar)} aria-hidden />
                  <span className="text-pretty">{s.title}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">{c.waiting}</p>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Lock className="size-3.5 shrink-0" aria-hidden /> {c.device}
        </p>
        <Button variant="outline" size="sm" disabled={!scam} onClick={openReport}>
          {c.full} <ArrowRight aria-hidden />
        </Button>
      </div>
    </div>
  );
}
