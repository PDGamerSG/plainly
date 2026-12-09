"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, ShieldAlert, TriangleAlert, CalendarClock } from "lucide-react";
import { cn } from "@/lib/utils";
import { analyzeWithRules, redact, formatMoney } from "@/lib/analysis";
import { formatDate } from "@/lib/analysis/extract";
import { CLAUSE_RULES } from "@/lib/analysis/risks";
import { SIGNALS } from "@/lib/analysis/scam";
import { LANGUAGES } from "@/lib/analysis/request";
import { GLOSSARY } from "@/lib/glossary";
import { CARC } from "@/lib/denial-codes";
import { SAMPLES, SAMPLE_HI } from "@/lib/samples";
import { useUiLang } from "@/lib/i18n";

const COPY = {
  en: {
    statsTitle: "What Plainly checks, today",
    stats: ["risky clause patterns", "scam warning signs", "jargon terms explained", "insurance claim codes", "explanation languages", "regions with help links"],
    galleryTitle: "Try it on a real-looking document",
    gallerySub: "Thirteen fictional documents, analyzed right now in your browser. Open one to see every finding linked to its sentence.",
    scam: "Likely scam",
    careful: "Be careful",
    important: (n: number) => `${n} important ${n === 1 ? "flag" : "flags"}`,
    noFlags: "No major flags",
    due: "Due",
    open: "Open",
    faqTitle: "Questions people ask",
    faq: [
      ["Is my document uploaded or stored?", "No. Files are read in your browser. Names, account, card, phone and ID numbers are masked on your device before any text is analyzed, and Plainly keeps no copy. Saved documents stay in your own browser."],
      ["Do I need an account or an AI key?", "No. The built-in rules engine finds dates, amounts, risky clauses and scam signs with no key. When an AI model is connected, explanations get more natural and can be written in your language."],
      ["Can it read a photo of a paper letter?", "Yes. Photos and screenshots are read with on-device text recognition, including Hindi and other Indian scripts. Several photos of a multi-page letter are read as one document."],
      ["Is this legal or financial advice?", "No. Plainly explains what a document says and suggests sensible next steps, with links to free official help. For decisions with serious consequences, talk to a qualified professional or legal aid."],
      ["How do I know a finding is right?", "Every deadline, amount and flag points to the exact sentence it came from. Click it to see it highlighted in the document and check it yourself."],
      ["Can my organisation use it?", "Yes. Banks, hospitals, utilities and legal aid groups can call the JSON API or add an “Explain this” button to their own pages with one script tag."],
    ],
  },
  hi: {
    statsTitle: "Plainly आज क्या-क्या जाँचता है",
    stats: ["जोखिम वाली शर्तों के पैटर्न", "धोखाधड़ी के चेतावनी संकेत", "कठिन शब्दों की व्याख्या", "बीमा दावे के कोड", "समझाने की भाषाएँ", "मदद वाले क्षेत्र"],
    galleryTitle: "असली जैसे दस्तावेज़ पर आज़माएँ",
    gallerySub: "तेरह काल्पनिक दस्तावेज़, अभी आपके ब्राउज़र में जाँचे गए। कोई भी खोलें और हर बात उसके वाक्य के साथ देखें।",
    scam: "शायद धोखाधड़ी",
    careful: "सावधान रहें",
    important: (n: number) => `${n} ज़रूरी चेतावनी`,
    noFlags: "कोई बड़ी चेतावनी नहीं",
    due: "देय",
    open: "खोलें",
    faqTitle: "लोग अक्सर पूछते हैं",
    faq: [
      ["क्या मेरा दस्तावेज़ अपलोड या सेव होता है?", "नहीं। फ़ाइलें आपके ब्राउज़र में पढ़ी जाती हैं। नाम, खाता, कार्ड, फ़ोन और पहचान नंबर आपके डिवाइस पर ही छिपा दिए जाते हैं, और Plainly कोई कॉपी नहीं रखता। सेव किए दस्तावेज़ आपके अपने ब्राउज़र में रहते हैं।"],
      ["क्या खाता या AI की चाबी चाहिए?", "नहीं। अपना नियम-इंजन बिना किसी चाबी के तारीखें, रकम, जोखिम वाली शर्तें और धोखाधड़ी के संकेत ढूँढता है। AI जुड़ने पर समझाना और सहज होता है और आपकी भाषा में होता है।"],
      ["क्या यह कागज़ की चिट्ठी की फ़ोटो पढ़ सकता है?", "हाँ। फ़ोटो और स्क्रीनशॉट डिवाइस पर ही पढ़े जाते हैं, हिन्दी और दूसरी भारतीय लिपियों में भी। कई पन्नों की चिट्ठी की फ़ोटो एक ही दस्तावेज़ की तरह पढ़ी जाती हैं।"],
      ["क्या यह कानूनी या वित्तीय सलाह है?", "नहीं। Plainly बताता है कि दस्तावेज़ में क्या लिखा है और समझदारी भरे अगले कदम सुझाता है, मुफ़्त आधिकारिक मदद के लिंक के साथ। गंभीर फ़ैसलों के लिए किसी जानकार या कानूनी सहायता से बात करें।"],
      ["कैसे पता चले कि कोई बात सही है?", "हर तारीख, रकम और चेतावनी उसी वाक्य की ओर इशारा करती है जहाँ से मिली। उस पर क्लिक करें, दस्तावेज़ में वह हाइलाइट होगा, खुद जाँच लें।"],
      ["क्या मेरी संस्था इसका उपयोग कर सकती है?", "हाँ। बैंक, अस्पताल, बिजली-पानी कंपनियाँ और कानूनी सहायता संस्थाएँ JSON API इस्तेमाल कर सकती हैं या एक स्क्रिप्ट टैग से अपनी वेबसाइट पर “समझाइए” बटन लगा सकती हैं।"],
    ],
  },
};

export function CoverageStats() {
  const c = COPY[useUiLang()];
  // Clause rules plus duplicate-charge detection; signal rules plus six link and sender checks.
  const values = [CLAUSE_RULES.length + 1, SIGNALS.length + 6, GLOSSARY.length, Object.keys(CARC).length, LANGUAGES.length, 4];
  return (
    <section className="mx-auto max-w-6xl px-4 pb-4 sm:px-6">
      <h2 className="sr-only">{c.statsTitle}</h2>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-3 lg:grid-cols-6">
        {values.map((v, i) => (
          <div key={i} className="bg-card px-4 py-5">
            <dd className="font-display text-4xl tracking-tight tabular-nums">{v}</dd>
            <dt className="mt-1 text-sm text-muted-foreground">{c.stats[i]}</dt>
          </div>
        ))}
      </dl>
    </section>
  );
}

const noop = () => () => {};
/** True only in the browser after hydration, so the analysis (which reads today's date) never runs at prerender. */
const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

export function SampleGallery() {
  const lang = useUiLang();
  const c = COPY[lang];
  const hydrated = useHydrated();
  const cards = useMemo(
    () =>
      SAMPLES.map((s) => {
        if (!hydrated) return { s, a: null, due: undefined, next: undefined, high: 0 };
        const a = analyzeWithRules(redact(s.text).text);
        const due = a.money.filter((m) => m.kind === "due" && m.currency !== "%").sort((x, y) => y.amount - x.amount)[0];
        const next = a.deadlines.find((d) => d.severity === "high") ?? a.deadlines[0];
        return { s, a, due, next, high: a.risks.filter((r) => r.severity === "high").length };
      }),
    [hydrated],
  );
  return (
    <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <h2 className="font-display text-4xl tracking-tight">{c.galleryTitle}</h2>
      <p className="mt-3 max-w-2xl text-muted-foreground text-pretty">{c.gallerySub}</p>
      <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(({ s, a, due, next, high }) => {
          const t = lang === "hi" ? (SAMPLE_HI[s.id] ?? s) : s;
          const scam = a?.scam.verdict === "likely_scam";
          return (
            <li key={s.id}>
              <Link
                href={`/app?sample=${s.id}`}
                className="group flex h-full flex-col rounded-xl border border-border bg-card p-4 transition-colors hover:border-brand/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium">{t.title}</p>
                  <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{t.blurb}</p>
                <div className="mt-auto flex min-h-6 flex-wrap gap-1.5 pt-4 text-xs">
                  {!a ? null : scam ? (
                    <span className="inline-flex items-center gap-1 rounded bg-risk-high/10 px-1.5 py-0.5 text-risk-high">
                      <ShieldAlert className="size-3" aria-hidden /> {c.scam} · {a.scam.score}/100
                    </span>
                  ) : a.scam.verdict === "be_careful" ? (
                    <span className="rounded bg-risk-medium/10 px-1.5 py-0.5 text-risk-medium">{c.careful}</span>
                  ) : (
                    <span className={cn("inline-flex items-center gap-1 rounded px-1.5 py-0.5", high ? "bg-risk-high/10 text-risk-high" : "bg-muted text-muted-foreground")}>
                      {high ? <TriangleAlert className="size-3" aria-hidden /> : null}
                      {high ? c.important(high) : c.noFlags}
                    </span>
                  )}
                  {due && !scam && (
                    <span className="rounded bg-brand/10 px-1.5 py-0.5 text-brand">
                      {c.due} {formatMoney(due.amount, due.currency)}
                    </span>
                  )}
                  {next && !scam && (
                    <span className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 text-muted-foreground">
                      <CalendarClock className="size-3" aria-hidden /> {formatDate(next.date)}
                    </span>
                  )}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function Faq() {
  const c = COPY[useUiLang()];
  return (
    <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
      <h2 className="font-display text-4xl tracking-tight">{c.faqTitle}</h2>
      <div className="mt-8 divide-y divide-border rounded-xl border border-border bg-card">
        {c.faq.map(([q, a]) => (
          <details key={q} className="group px-5 py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
              {q}
              <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <p className="mt-2 text-sm text-muted-foreground text-pretty">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
