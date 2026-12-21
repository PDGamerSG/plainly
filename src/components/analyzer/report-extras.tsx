"use client";

import { useEffect, useMemo, useState } from "react";
import { Calculator, Check, Copy, Download, Loader2, MessageCircleQuestion, PenLine, Quote, Send, Sparkles, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { redact, todayIso } from "@/lib/analysis";
import { ReportSection } from "./report-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { buildMathChecks } from "@/lib/mathchecks";
import { LETTER_KINDS, suggestedLetters, templateLetter, type LetterKind } from "@/lib/letters";
import { answerFromReport, MAX_QUESTION, retrieve } from "@/lib/ask";
import { starterQuestions } from "@/lib/starters";
import { downloadFile } from "@/lib/ics";
import type { AnalysisSession } from "./workspace";
import { VoiceButton } from "./voice-button";
import { LETTER_LABELS_HI, useT, useUiLang, type MsgKey } from "@/lib/i18n";
import { PayPlan } from "./pay-plan";

export const EXTRA_TABS: { value: string; label: MsgKey }[] = [
  { value: "ask", label: "tab.ask" },
  { value: "letter", label: "tab.letter" },
  { value: "math", label: "tab.math" },
];

export interface Status {
  ai: { provider: string; model: string } | null;
  wolfram: boolean;
  sarvam?: boolean;
  scamGraph?: boolean;
}

let statusPromise: Promise<Status> | null = null;
const loadStatus = () =>
  (statusPromise ??= fetch("/api/status")
    .then((r) => r.json() as Promise<Status>)
    .catch(() => ({ ai: null, wolfram: false, sarvam: false, scamGraph: false })));

/** Which optional services the server has keys for. Fetched once per page. */
export function useStatus() {
  const [status, setStatus] = useState<Status | null>(null);
  useEffect(() => {
    let live = true;
    loadStatus().then((s) => live && setStatus(s));
    return () => {
      live = false;
    };
  }, []);
  return status;
}

export function AskSection({ session }: { session: AnalysisSession }) {
  const status = useStatus();
  const t = useT();
  return (
    <ReportSection id="ask" title={t("tab.ask")} icon={MessageCircleQuestion}>
      <AskPanel session={session} status={status} />
    </ReportSection>
  );
}

export function LetterSection({ session }: { session: AnalysisSession }) {
  const t = useT();
  return (
    <ReportSection id="letter" title={t("tab.letter")} icon={PenLine}>
      <LetterPanel session={session} />
    </ReportSection>
  );
}

export function MathSection({ session }: { session: AnalysisSession }) {
  const status = useStatus();
  const t = useT();
  return (
    <ReportSection id="math" title={t("tab.math")} icon={Calculator}>
      <MathPanel session={session} status={status} />
    </ReportSection>
  );
}

/* ------------------------------------------------------------------ */

interface Turn {
  role: "user" | "assistant";
  content: string;
  quotes?: string[];
}

function AskPanel({ session, status }: { session: AnalysisSession; status: Status | null }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const t = useT();
  const lang = useUiLang();
  const starters = useMemo(() => starterQuestions(session.analysis, lang), [session.analysis, lang]);

  const ask = async (question: string) => {
    if (!question.trim() || busy) return;
    const next: Turn[] = [...turns, { role: "user", content: question }];
    setTurns(next);
    setQ("");
    setBusy(true);
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          text: session.text,
          question,
          language: session.options.language,
          findings: session.analysis.risks.slice(0, 12).map((r) => `${r.title}: ${r.explanation}`.slice(0, 500)),
          history: turns.slice(-8).map((t) => ({ role: t.role, content: t.content })),
        }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setTurns([...next, { role: "assistant", content: data.answer, quotes: data.quotes }]);
    } catch {
      const known = answerFromReport(session.analysis, question, todayIso());
      const quotes = known ? [known.quote] : retrieve(session.text, question);
      setTurns([
        ...next,
        {
          role: "assistant",
          content: known ? known.answer : quotes.length ? t("ask.related") : t("ask.notFound"),
          quotes,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <MessageCircleQuestion className="size-4" aria-hidden />
        {status?.ai ? t("ask.aiNote") : t("ask.noAiNote")}
      </p>
      {turns.length === 0 && (
        <div className="flex flex-wrap gap-2">
          {starters.map((s) => (
            <button key={s} onClick={() => ask(s)} className="rounded-full border border-border bg-card px-3 py-1.5 text-sm hover:border-brand/50">
              {s}
            </button>
          ))}
        </div>
      )}
      <ol className="space-y-3" aria-live="polite">
        {turns.map((t, i) => (
          <li key={i} className={cn("flex", t.role === "user" && "justify-end")}>
            <div
              className={cn(
                "max-w-[90%] rounded-2xl px-4 py-2.5 text-[15px]",
                t.role === "user" ? "bg-primary text-primary-foreground" : "border border-border bg-card",
              )}
            >
              <p className="whitespace-pre-wrap text-pretty">{t.content}</p>
              {t.quotes && t.quotes.length > 0 && (
                <ul className="mt-2 space-y-1.5">
                  {t.quotes.map((qt) => (
                    <li key={qt} className="flex gap-1.5 text-xs text-muted-foreground">
                      <Quote className="mt-0.5 size-3 shrink-0" aria-hidden />
                      <span className="mark text-foreground">{qt}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        ))}
        {busy && (
          <li className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> {t("ask.reading")}
          </li>
        )}
      </ol>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void ask(q);
        }}
      >
        <label htmlFor="ask-q" className="sr-only">
          Ask a question about this document
        </label>
        <Input id="ask-q" maxLength={MAX_QUESTION} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("ask.placeholder")} className="h-10 bg-card" />
        {status?.sarvam && <VoiceButton onText={(t) => void ask(t)} disabled={busy} />}
        <Button type="submit" size="lg" className="h-10" disabled={busy || q.trim().length < 2} aria-label="Ask">
          <Send aria-hidden />
        </Button>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function LetterPanel({ session }: { session: AnalysisSession }) {
  const t = useT();
  const lang = useUiLang();
  const a = session.analysis;
  const suggested = useMemo(() => suggestedLetters(a), [a]);
  const [kind, setKind] = useState<LetterKind>(suggested[0] ?? "clarify_terms");
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [letter, setLetter] = useState<{ subject: string; body: string; source?: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const draft = async () => {
    setBusy(true);
    // The name never leaves the device, and the note is masked first. Both go into the letter here.
    const masked = redact(notes);
    const fill = (s: string) => masked.redactions.reduce((out, r) => out.replace(r.replacement, () => r.original), name.trim() ? s.replaceAll("[Your name]", name.trim()) : s);
    try {
      const res = await fetch("/api/letter", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind, analysis: a, notes: masked.text, language: session.options.language }),
      });
      if (!res.ok) throw new Error();
      const got: { subject: string; body: string; source?: string } = await res.json();
      setLetter({ ...got, subject: fill(got.subject), body: fill(got.body) });
    } catch {
      setLetter({ ...templateLetter(kind, a, { yourName: name, notes }), source: "template" });
    } finally {
      setBusy(false);
    }
  };

  const ordered = [
    ...LETTER_KINDS.filter((k) => suggested.includes(k.id)),
    ...LETTER_KINDS.filter((k) => !suggested.includes(k.id)),
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2">
        {ordered.map((k) => (
          <button
            key={k.id}
            onClick={() => {
              setKind(k.id);
              setLetter(null);
            }}
            className={cn(
              "flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors",
              kind === k.id ? "border-brand bg-brand/[0.06]" : "border-border bg-card hover:border-brand/40",
            )}
            aria-pressed={kind === k.id}
          >
            <span>{lang === "hi" ? (LETTER_LABELS_HI[k.id] ?? k.label) : k.label}</span>
            {suggested.includes(k.id) && <span className="text-[10px] font-medium tracking-wide text-brand uppercase">{t("letter.suggested")}</span>}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
        <label className="space-y-1 text-sm">
          <span className="font-medium">{t("letter.name")}</span>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("letter.namePh")} className="bg-card" />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">{t("letter.notes")}</span>
          <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t("letter.notesPh")} className="bg-card" />
        </label>
      </div>
      <Button onClick={draft} disabled={busy}>
        {busy ? <Loader2 className="animate-spin" aria-hidden /> : <PenLine aria-hidden />} {t("letter.draft")}
      </Button>

      {letter && (
        <div className="rounded-xl border border-border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
            <p className="min-w-0 truncate text-sm font-medium">{letter.subject}</p>
            <div className="flex gap-1.5">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  navigator.clipboard.writeText(`${letter.subject}\n\n${letter.body}`);
                  toast.success(t("letter.copied"));
                }}
              >
                <Copy aria-hidden /> {t("letter.copy")}
              </Button>
              <Button size="sm" variant="outline" onClick={() => downloadFile("plainly-letter.txt", `${letter.subject}\n\n${letter.body}`, "text/plain")}>
                <Download aria-hidden /> {t("letter.save")}
              </Button>
            </div>
          </div>
          <Textarea
            value={letter.body}
            onChange={(e) => setLetter({ ...letter, body: e.target.value })}
            className="min-h-80 rounded-none border-0 bg-transparent font-display text-[15px] leading-relaxed focus-visible:ring-0"
            aria-label="Letter text (editable)"
          />
          <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
            {letter.source === "ai" ? (
              <span className="inline-flex items-center gap-1">
                <Sparkles className="size-3" /> {t("letter.ai")}
              </span>
            ) : (
              t("letter.template")
            )}
          </p>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function MathPanel({ session, status }: { session: AnalysisSession; status: Status | null }) {
  const t = useT();
  const lang = useUiLang();
  const checks = useMemo(() => buildMathChecks(session.analysis, undefined, lang), [session.analysis, lang]);
  const [verified, setVerified] = useState<Record<string, { result?: string; error?: string; busy?: boolean }>>({});

  const verify = async (id: string, query: string) => {
    setVerified((v) => ({ ...v, [id]: { busy: true } }));
    try {
      const res = await fetch("/api/compute", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      setVerified((v) => ({ ...v, [id]: res.ok ? { result: data.result } : { error: data.error } }));
    } catch {
      setVerified((v) => ({ ...v, [id]: { error: "Could not reach Wolfram|Alpha." } }));
    }
  };

  if (!checks.length)
    return (
      <div className="space-y-3">
        <PayPlan analysis={session.analysis} />
        <p className="flex items-center gap-2 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
          <Calculator className="size-4" aria-hidden /> {t("math.none")}
        </p>
      </div>
    );

  return (
    <div className="space-y-3">
      <PayPlan analysis={session.analysis} />
      <p className="text-sm text-muted-foreground">
        {t("math.intro")} {status?.wolfram ? t("math.wolfram") : t("math.noWolfram")}
      </p>
      {checks.map((c) => {
        const v = verified[c.id];
        return (
          <article
            key={c.id}
            className={cn(
              "rounded-lg border p-4",
              c.status === "warn" ? "border-risk-medium/40 bg-risk-medium/[0.05]" : c.status === "ok" ? "border-safe/30 bg-safe/[0.04]" : "border-border bg-card",
            )}
          >
            <h3 className="flex items-center gap-2 font-medium">
              {c.status === "warn" ? (
                <TriangleAlert className="size-4 text-risk-medium" aria-hidden />
              ) : c.status === "ok" ? (
                <Check className="size-4 text-safe" aria-hidden />
              ) : (
                <Calculator className="size-4 text-brand" aria-hidden />
              )}
              {c.title}
            </h3>
            <p className="mt-1.5 text-sm text-pretty">{c.result}</p>
            <p className="mt-2 rounded bg-muted/70 px-2 py-1 font-mono text-xs text-muted-foreground">{c.working}</p>
            {status?.wolfram && (
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                <Button size="xs" variant="outline" onClick={() => verify(c.id, c.wolframQuery)} disabled={v?.busy}>
                  {v?.busy ? <Loader2 className="animate-spin" /> : null} {t("math.verify")}
                </Button>
                {v?.result && (
                  <span className="text-safe">
                    Wolfram|Alpha: <span className="font-mono">{v.result}</span>
                  </span>
                )}
                {v?.error && <span className="text-risk-high">{v.error}</span>}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
