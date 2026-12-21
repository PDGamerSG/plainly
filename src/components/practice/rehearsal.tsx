"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Circle, Lightbulb, Phone, PhoneOff, RotateCcw, Send, ShieldAlert, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { redact, type Analysis } from "@/lib/analysis";
import { buildScenario, newCall, respond, scoreCall, type CallState, type Goal, type Turn } from "@/lib/rehearse";
import { useStatus } from "@/components/analyzer/report-extras";
import { VoiceButton } from "@/components/analyzer/voice-button";
import { useUiLang } from "@/lib/i18n";

const COPY = {
  en: {
    practice: "Practice call",
    introCall: (role: string) => `The ${role.toLowerCase()} is played by Plainly, using this document. It will push back once, the way real ones do. Nothing here reaches a real company.`,
    introScam: "Plainly plays the caller behind this message. Say no, say who you will check with, and end the call. Nothing here reaches a real person.",
    start: "Start the call",
    ready: "Things worth saying",
    readyScam: "How to win this one",
    end: "End call",
    soundOn: "Read replies aloud",
    soundOff: "Stop reading replies aloud",
    you: "You",
    typing: "Speaking…",
    placeholder: "Say it in your own words",
    send: "Say it",
    hint: "Give me a line",
    met: (d: number, t: number) => `${d} of ${t} covered`,
    warn: "That sounded like agreeing to pay or sharing a code. You can take it back: say you want it checked first.",
    resultAll: "You covered everything.",
    result: (d: number, t: number) => `You covered ${d} of ${t}.`,
    resultGave: "You agreed to pay, or shared a code, during the call. On a real call, say \"I'm not paying anything until this is checked\".",
    next: "Next time, also say",
    again: "Call again",
    done: "Close",
    callLabel: "Call transcript",
  },
  hi: {
    practice: "अभ्यास कॉल",
    introCall: (role: string) => `${role} की भूमिका Plainly इसी दस्तावेज़ से निभाता है। असली लोगों की तरह यह एक बार दबाव भी डालेगा। यहाँ की कोई बात किसी असली कंपनी तक नहीं जाती।`,
    introScam: "इस मैसेज के पीछे वाले कॉलर की भूमिका Plainly निभाता है। मना करें, बताएँ कि खुद किससे जाँचेंगे, और फ़ोन काट दें। यहाँ की बात किसी असली व्यक्ति तक नहीं जाती।",
    start: "कॉल शुरू करें",
    ready: "क्या-क्या कहना अच्छा रहेगा",
    readyScam: "इसे कैसे जीतें",
    end: "कॉल ख़त्म करें",
    soundOn: "जवाब बोलकर सुनाएँ",
    soundOff: "बोलकर सुनाना बंद करें",
    you: "आप",
    typing: "बोल रहे हैं…",
    placeholder: "अपने शब्दों में कहें",
    send: "कहें",
    hint: "एक लाइन सुझाएँ",
    met: (d: number, t: number) => `${t} में से ${d} बातें कहीं`,
    warn: "यह पैसे देने या कोड बताने की सहमति जैसा लगा। आप वापस ले सकते हैं: कहें कि पहले जाँच हो।",
    resultAll: "आपने सब कुछ कह दिया।",
    result: (d: number, t: number) => `आपने ${t} में से ${d} बातें कहीं।`,
    resultGave: "कॉल में आपने पैसे देने की सहमति दी या कोड बताया। असली कॉल पर कहें: \"जाँच होने तक मैं कोई भुगतान नहीं करूँगा/करूँगी\"।",
    next: "अगली बार यह भी कहें",
    again: "फिर से कॉल करें",
    done: "बंद करें",
    callLabel: "कॉल की बातचीत",
  },
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** A practice phone call about one document: the transcript, a checklist that fills in, and a result. */
export function Rehearsal({ analysis }: { analysis: Analysis }) {
  const lang = useUiLang();
  const c = COPY[lang];
  const status = useStatus();
  const scenario = buildScenario(analysis);
  const role = scenario.role[lang];
  const [phase, setPhase] = useState<"idle" | "live" | "done">("idle");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [call, setCall] = useState<CallState>(newCall);
  const [line, setLine] = useState("");
  const [busy, setBusy] = useState(false);
  const [sound, setSound] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [warn, setWarn] = useState(false);
  const logRef = useRef<HTMLOListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);
  // Replies that arrive after the call was ended or restarted belong to an old call.
  const callId = useRef(0);

  useEffect(() => {
    if (phase !== "live") return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [turns, busy]);
  useEffect(() => {
    if (phase === "done") resultRef.current?.focus();
  }, [phase]);

  const say = (text: string, on = sound) => {
    const synth = window.speechSynthesis;
    if (!on || !synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "hi" ? "hi-IN" : "en-US";
    synth.speak(u);
  };

  const start = () => {
    callId.current++;
    setTurns([{ who: "them", text: scenario.opening[lang] }]);
    setCall(newCall());
    setSeconds(0);
    setWarn(false);
    setLine("");
    setBusy(false);
    setPhase("live");
    say(scenario.opening[lang]);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const finish = () => {
    callId.current++;
    window.speechSynthesis?.cancel();
    setBusy(false);
    setPhase("done");
  };

  const speak = async (text: string) => {
    const said = text.trim().slice(0, 600);
    if (!said || busy || phase !== "live") return;
    const id = callId.current;
    const mine = turns.filter((t) => t.who === "you").length;
    const r = respond(analysis, scenario, call, said, mine, lang);
    setWarn(r.state.gaveIn && !call.gaveIn);
    setCall(r.state);
    const soFar: Turn[] = [...turns, { who: "you", text: said }];
    setTurns(soFar);
    setLine("");
    setBusy(true);
    let reply = r.reply;
    if (scenario.kind === "call" && status?.ai) {
      try {
        const res = await fetch("/api/rehearse", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ role: scenario.role.en, org: scenario.org, scripted: r.reply, history: turns.slice(-10).map((t) => ({ ...t, text: redact(t.text).text })), said: redact(said).text, language: lang }),
          signal: AbortSignal.timeout(9000),
        });
        if (res.ok) reply = ((await res.json()) as { reply: string }).reply;
      } catch {
        /* The scripted line is already a full answer. */
      }
    } else {
      await new Promise((done) => setTimeout(done, 550));
    }
    if (callId.current !== id) return;
    setTurns([...soFar, { who: "them", text: reply }]);
    setBusy(false);
    say(reply);
    if (r.state.over) setTimeout(() => callId.current === id && finish(), 1400);
    else inputRef.current?.focus();
  };

  const nextGoal = scenario.goals.find((g) => !call.met.includes(g.id));
  const result = scoreCall(scenario, call);

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-background">
      <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3 sm:px-5">
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", scenario.kind === "scam" ? "bg-risk-high/10 text-risk-high" : "bg-brand/10 text-brand")}>
          {scenario.kind === "scam" ? <ShieldAlert className="size-5" aria-hidden /> : <Phone className="size-5" aria-hidden />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{role}</p>
          <p className="truncate text-xs text-muted-foreground">
            {phase === "live" ? <span className="tabular-nums">{clock(seconds)}</span> : c.practice}
            {scenario.org && ` · ${scenario.org}`}
          </p>
        </div>
        {phase === "live" && (
          <>
            <Button
              variant="outline"
              size="icon"
              aria-pressed={sound}
              aria-label={sound ? c.soundOff : c.soundOn}
              title={sound ? c.soundOff : c.soundOn}
              onClick={() => {
                if (sound) window.speechSynthesis?.cancel();
                setSound(!sound);
              }}
            >
              {sound ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}
            </Button>
            <Button variant="destructive" onClick={finish}>
              <PhoneOff aria-hidden /> {c.end}
            </Button>
          </>
        )}
      </div>

      {phase === "idle" && (
        <div className="p-4 sm:p-5">
          <p className="max-w-prose text-sm text-pretty text-muted-foreground">{scenario.kind === "scam" ? c.introScam : c.introCall(role)}</p>
          <p className="mt-4 text-sm font-medium">{scenario.kind === "scam" ? c.readyScam : c.ready}</p>
          <GoalList goals={scenario.goals} met={[]} className="mt-2 grid gap-x-6 gap-y-1.5 sm:grid-cols-2" />
          <Button size="lg" className="mt-5" onClick={start}>
            <Phone aria-hidden /> {c.start}
          </Button>
        </div>
      )}

      {phase === "live" && (
        <div className="grid md:grid-cols-[minmax(0,1fr)_15rem]">
          <div className="flex min-w-0 flex-col">
            <ol ref={logRef} aria-label={c.callLabel} aria-live="polite" className="flex h-80 flex-col gap-3 overflow-y-auto px-4 py-4 sm:px-5">
              {turns.map((t, i) => (
                <li key={i} className={cn("max-w-[85%]", t.who === "you" ? "self-end" : "self-start")}>
                  <span className="sr-only">{t.who === "you" ? c.you : role}: </span>
                  <p className={cn("rounded-2xl px-3.5 py-2 text-[15px] text-pretty", t.who === "you" ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-muted")}>{t.text}</p>
                </li>
              ))}
              {busy && <li className="self-start text-sm text-muted-foreground">{c.typing}</li>}
            </ol>
            {warn && (
              <p role="alert" className="mx-4 mb-3 rounded-lg border border-risk-high/30 bg-risk-high/[0.06] px-3 py-2 text-sm text-pretty sm:mx-5">
                {c.warn}
              </p>
            )}
            <div className="mt-auto border-t border-border p-3 sm:px-5">
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void speak(line);
                }}
              >
                <Input
                  ref={inputRef}
                  value={line}
                  onChange={(e) => setLine(e.target.value)}
                  placeholder={c.placeholder}
                  aria-label={c.placeholder}
                  maxLength={600}
                  autoComplete="off"
                  className="h-10 min-w-0 flex-1 bg-card"
                />
                {status?.sarvam && <VoiceButton onText={(t) => void speak(t)} disabled={busy} />}
                <Button type="submit" size="lg" disabled={busy || !line.trim()} aria-label={c.send}>
                  <Send aria-hidden />
                </Button>
              </form>
              {nextGoal && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2 -ml-2 text-muted-foreground"
                  onClick={() => {
                    setLine(nextGoal.example[lang]);
                    inputRef.current?.focus();
                  }}
                >
                  <Lightbulb aria-hidden /> {c.hint}
                </Button>
              )}
            </div>
          </div>
          <div className="border-t border-border p-4 md:border-t-0 md:border-l">
            <p className="text-xs text-muted-foreground" aria-live="polite">
              {c.met(call.met.length, scenario.goals.length)}
            </p>
            <GoalList goals={scenario.goals} met={call.met} className="mt-3 space-y-2.5" />
          </div>
        </div>
      )}

      {phase === "done" && (
        <div className="p-4 sm:p-5">
          <h3 ref={resultRef} tabIndex={-1} className="font-display text-2xl outline-none">
            {result.missed.length === 0 && !result.gaveIn ? c.resultAll : c.result(result.met.length, scenario.goals.length)}
          </h3>
          {result.gaveIn && <p className="mt-3 max-w-prose rounded-lg border border-risk-high/30 bg-risk-high/[0.06] px-3 py-2 text-sm text-pretty">{c.resultGave}</p>}
          <GoalList goals={scenario.goals} met={call.met} className="mt-4 grid gap-x-6 gap-y-1.5 sm:grid-cols-2" />
          {result.missed.length > 0 && (
            <div className="mt-5">
              <p className="text-sm font-medium">{c.next}</p>
              <ul className="mt-2 space-y-2">
                {result.missed.map((g) => (
                  <li key={g.id} className="rounded-lg bg-muted px-3 py-2 text-[15px] text-pretty">
                    &ldquo;{g.example[lang]}&rdquo;
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-5 flex gap-2">
            <Button onClick={start}>
              <RotateCcw aria-hidden /> {c.again}
            </Button>
            <Button variant="outline" onClick={() => setPhase("idle")}>
              {c.done}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function GoalList({ goals, met, className }: { goals: Goal[]; met: string[]; className?: string }) {
  const lang = useUiLang();
  return (
    <ul className={className}>
      {goals.map((g) => {
        const on = met.includes(g.id);
        return (
          <li key={g.id} className={cn("flex items-start gap-2 text-sm transition-colors duration-200", on ? "text-foreground" : "text-muted-foreground")}>
            <span className={cn("mt-0.5 grid size-4 shrink-0 place-items-center rounded-full transition-colors duration-200", on && "bg-safe text-background")}>
              {on ? <Check className="size-3" strokeWidth={3} aria-hidden /> : <Circle className="size-4" aria-hidden />}
            </span>
            <span className="text-pretty">
              {g.label[lang]}
              {on && <span className="sr-only"> ✓</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
