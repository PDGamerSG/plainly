"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarPlus, Check, Mail, MessageSquareText, RotateCcw, ScrollText, ShieldAlert, ShieldCheck, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { drawRound, markTells, scoreRound, type DrillItem } from "@/lib/drill";
import { buildIcs, downloadFile } from "@/lib/ics";
import { useUiLang } from "@/lib/i18n";

const COPY = {
  en: {
    start: "Start a round",
    intro: "Eight messages. Some are scams, some are genuine. Decide, then see what gave it away.",
    of: (i: number, n: number) => `Message ${i} of ${n}`,
    scam: "It's a scam",
    real: "It's real",
    right: "Right.",
    wrong: "Not this time.",
    isScam: "This is a scam.",
    isReal: "This one is genuine.",
    next: "Next message",
    finish: "See how you did",
    done: "Round finished",
    caught: (a: number, b: number) => `${a} of ${b}`,
    caughtLabel: "scams caught",
    trustedLabel: "genuine messages trusted",
    both: "Both matter. Doubting everything means missing real bills and appointments.",
    again: "Another round",
    remind: "Remind me in 3 months",
    remindWhy: "Practice wears off. In one trial, people kept the benefit at six months only when they had a reminder at three.",
    remindTitle: "Scam practice: one round, two minutes",
    check: "Check a message you received",
    from: "From",
  },
  hi: {
    start: "एक राउंड शुरू करें",
    intro: "आठ मैसेज। कुछ धोखे हैं, कुछ असली। फ़ैसला करें, फिर देखें कि पहचान किससे हुई।",
    of: (i: number, n: number) => `${n} में से मैसेज ${i}`,
    scam: "यह धोखा है",
    real: "यह असली है",
    right: "सही।",
    wrong: "इस बार नहीं।",
    isScam: "यह धोखा है।",
    isReal: "यह असली मैसेज है।",
    next: "अगला मैसेज",
    finish: "नतीजा देखें",
    done: "राउंड पूरा हुआ",
    caught: (a: number, b: number) => `${b} में से ${a}`,
    caughtLabel: "धोखे पकड़े",
    trustedLabel: "असली मैसेज पहचाने",
    both: "दोनों ज़रूरी हैं। हर चीज़ पर शक करने से असली बिल और अपॉइंटमेंट छूट जाते हैं।",
    again: "एक और राउंड",
    remind: "3 महीने बाद याद दिलाएँ",
    remindWhy: "अभ्यास का असर घटता है। एक अध्ययन में छह महीने बाद फ़ायदा उन्हीं को रहा जिन्हें तीन महीने पर याद दिलाया गया।",
    remindTitle: "धोखा पहचानने का अभ्यास: एक राउंड, दो मिनट",
    check: "अपना आया मैसेज जाँचें",
    from: "भेजने वाला",
  },
};

const ICON = { sms: MessageSquareText, email: Mail, letter: ScrollText };

/** "Real or scam?": one message at a time, with the giveaway phrases marked after each answer. */
export function Drill() {
  const lang = useUiLang();
  const c = COPY[lang];
  const [round, setRound] = useState<DrillItem[]>([]);
  const [at, setAt] = useState(0);
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [finished, setFinished] = useState(false);
  const headRef = useRef<HTMLHeadingElement>(null);
  const focusHead = () => requestAnimationFrame(() => headRef.current?.focus());

  const start = () => {
    setRound(drawRound());
    setAt(0);
    setAnswers({});
    setFinished(false);
    focusHead();
  };

  const remind = () => {
    const d = new Date();
    d.setMonth(d.getMonth() + 3);
    const date = d.toISOString().slice(0, 10);
    const deadline = { id: "practice", date, label: c.remindTitle, severity: "low" as const, evidence: { quote: `${window.location.origin}/practice` } };
    downloadFile("plainly-practice.ics", buildIcs([{ deadline, docTitle: "Plainly" }]), "text/calendar");
  };

  if (!round.length) {
    return (
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-8">
        <p className="max-w-prose text-lg text-pretty">{c.intro}</p>
        <Button size="lg" className="mt-5" onClick={start}>
          {c.start} <ArrowRight aria-hidden />
        </Button>
      </div>
    );
  }

  if (finished) {
    const s = scoreRound(round, answers);
    return (
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-8">
        <h2 ref={headRef} tabIndex={-1} className="font-display text-2xl outline-none">
          {c.done}
        </h2>
        <div className="mt-5 flex flex-wrap gap-x-12 gap-y-5">
          <p>
            <span className="figure block text-4xl">{c.caught(s.caught, s.scams)}</span>
            <span className="text-sm text-muted-foreground">{c.caughtLabel}</span>
          </p>
          <p>
            <span className="figure block text-4xl">{c.caught(s.trusted, s.genuine)}</span>
            <span className="text-sm text-muted-foreground">{c.trustedLabel}</span>
          </p>
        </div>
        <p className="mt-5 max-w-prose text-pretty">{c.both}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button size="lg" onClick={start}>
            <RotateCcw aria-hidden /> {c.again}
          </Button>
          <Button size="lg" variant="outline" onClick={remind}>
            <CalendarPlus aria-hidden /> {c.remind}
          </Button>
          <Link href="/app" className={buttonVariants({ size: "lg", variant: "outline" })}>
            {c.check}
          </Link>
        </div>
        <p className="mt-3 max-w-prose text-xs text-pretty text-muted-foreground">
          {c.remindWhy}{" "}
          <a className="underline underline-offset-2 hover:text-foreground" href="https://schaeffer.usc.edu/?p=6970" target="_blank" rel="noreferrer">
            USC / FINRA Foundation, 2021
          </a>
        </p>
      </div>
    );
  }

  const item = round[at];
  const answer = answers[item.id];
  const answered = answer !== undefined;
  const correct = answer === item.isScam;
  const Icon = ICON[item.channel];

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-8">
      <div className="flex items-center justify-between gap-4">
        <h2 ref={headRef} tabIndex={-1} className="text-sm font-medium outline-none">
          {c.of(at + 1, round.length)}
        </h2>
        <div className="flex gap-1.5" aria-hidden>
          {round.map((d, i) => (
            <span
              key={d.id}
              className={cn(
                "h-1.5 w-5 rounded-full transition-colors duration-200",
                answers[d.id] === undefined ? (i === at ? "bg-foreground/40" : "bg-muted") : answers[d.id] === d.isScam ? "bg-safe" : "bg-risk-high",
              )}
            />
          ))}
        </div>
      </div>

      <figure className="mx-auto mt-6 max-w-xl">
        <figcaption className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
          <Icon className="size-4" aria-hidden />
          <span className="sr-only">{c.from}</span> {item.from}
        </figcaption>
        <blockquote lang="en" className="rounded-2xl rounded-tl-md bg-background p-4 text-[17px] leading-relaxed break-words shadow-sm ring-1 ring-border sm:p-5">
          {answered
            ? markTells(item.text, item.tells).map((p, i) =>
                p.mark ? (
                  <mark key={i} className={cn("rounded-[0.2em] px-0.5 text-foreground", item.isScam ? "bg-risk-high/20" : "bg-safe/25")}>
                    {p.text}
                  </mark>
                ) : (
                  <span key={i}>{p.text}</span>
                ),
              )
            : item.text}
        </blockquote>
      </figure>

      <div className="mx-auto mt-5 max-w-xl" aria-live="polite">
        {!answered ? (
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" className="h-12 text-base" onClick={() => setAnswers({ ...answers, [item.id]: true })}>
              <ShieldAlert className="text-risk-high" aria-hidden /> {c.scam}
            </Button>
            <Button variant="outline" className="h-12 text-base" onClick={() => setAnswers({ ...answers, [item.id]: false })}>
              <ShieldCheck className="text-safe" aria-hidden /> {c.real}
            </Button>
          </div>
        ) : (
          <div>
            <p className="flex items-center gap-2 font-medium">
              <span className={cn("grid size-5 place-items-center rounded-full text-background", correct ? "bg-safe" : "bg-risk-high")}>
                {correct ? <Check className="size-3.5" strokeWidth={3} aria-hidden /> : <X className="size-3.5" strokeWidth={3} aria-hidden />}
              </span>
              {correct ? c.right : c.wrong} {item.isScam ? c.isScam : c.isReal}
            </p>
            <p className="mt-2 text-pretty">{item.why[lang]}</p>
            <Button
              size="lg"
              className="mt-4"
              autoFocus
              onClick={() => {
                if (at + 1 === round.length) setFinished(true);
                else setAt(at + 1);
                focusHead();
              }}
            >
              {at + 1 === round.length ? c.finish : c.next} <ArrowRight aria-hidden />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
