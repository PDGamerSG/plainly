"use client";

import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  FileUp,
  GitCompareArrows,
  Loader2,
  Lock,
  Minus,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { analyzeWithRules, redact } from "@/lib/analysis";
import { formatDate } from "@/lib/analysis/extract";
import { ACCEPT, ingestFile } from "@/lib/client/ingest";
import { compareDocuments, compareHeadline, type ChangedClause, type Comparison } from "@/lib/compare";
import { COMPARE_SAMPLE } from "@/lib/compare-samples";
import { useUiLang } from "@/lib/i18n";

const CV = {
  en: {
    title: "What changed?",
    intro: "A lease renewal, updated terms, this year's policy. Put the old and new versions side by side and see every changed number and clause.",
    older: "Older version",
    newer: "Newer version",
    compare: "Compare",
    sample: "Try a lease renewal",
    local: "Runs entirely in your browser. Nothing is sent anywhere.",
    needBoth: "Add both versions first. Each needs at least a few sentences.",
    file: "File",
    reading: "Reading",
    readFail: "Could not read that file.",
    pastePh: "Paste the text here, or choose a PDF or photo",
    edit: "Edit versions",
    masked: (n: number) => `${n} personal detail${n === 1 ? "" : "s"} masked`,
    changed: "Changed", added: "New", removed: "Removed", unchanged: "Unchanged", newRisks: "New risky terms",
    numbers: "Numbers that changed", risky: "Risky terms", newRisk: "New:", gone: "Gone:", dates: "Dates", none: "none",
    wording: "Changed wording", addedTitle: "New in the newer version", removedTitle: "Removed",
    foot: "“Worse” and “better” are a rough reading of the numbers: higher costs and longer lock-ins count as worse. Read the changed wording before you sign.",
    verdictChanged: "Changed", worse: "Worse", better: "Better",
    headline: null as null | ((c: Comparison) => string),
  },
  hi: {
    title: "क्या बदला?",
    intro: "किराए का नवीनीकरण, नई शर्तें, इस साल की पॉलिसी। पुराना और नया रूप साथ रखें और हर बदली रकम और शर्त देखें।",
    older: "पुराना रूप",
    newer: "नया रूप",
    compare: "तुलना करें",
    sample: "किराए के नवीनीकरण का नमूना",
    local: "सब कुछ आपके ब्राउज़र में ही होता है। कुछ भी कहीं नहीं भेजा जाता।",
    needBoth: "पहले दोनों रूप डालें। हर एक में कम से कम कुछ वाक्य हों।",
    file: "फ़ाइल",
    reading: "पढ़ रहे हैं",
    readFail: "यह फ़ाइल पढ़ी नहीं जा सकी।",
    pastePh: "टेक्स्ट यहाँ पेस्ट करें, या PDF/फ़ोटो चुनें",
    edit: "दस्तावेज़ बदलें",
    masked: (n: number) => `${n} निजी जानकारियाँ छिपाई गईं`,
    changed: "बदले", added: "नए", removed: "हटाए", unchanged: "वैसे ही", newRisks: "नई जोखिम वाली शर्तें",
    numbers: "बदली हुई रकमें और अवधि", risky: "जोखिम वाली शर्तें", newRisk: "नई:", gone: "हटी:", dates: "तारीखें", none: "कोई नहीं",
    wording: "बदले हुए शब्द", addedTitle: "नए रूप में जोड़ा गया", removedTitle: "हटाया गया",
    foot: "“बदतर” और “बेहतर” रकमों का मोटा अनुमान है: ज़्यादा खर्च और लंबी बंदिश बदतर मानी जाती है। साइन करने से पहले बदले शब्द ज़रूर पढ़ें।",
    verdictChanged: "बदला", worse: "बदतर", better: "बेहतर",
    headline: (c: Comparison) => {
      const parts: string[] = [];
      if (c.changed.length) parts.push(`${c.changed.length} शर्तें बदलीं`);
      if (c.added.length) parts.push(`${c.added.length} नई`);
      if (c.removed.length) parts.push(`${c.removed.length} हटाई गईं`);
      if (!parts.length) return "शब्दों में कोई फ़र्क नहीं मिला।";
      const worse = c.changed.filter((x) => x.worse === true).length;
      const better = c.changed.filter((x) => x.worse === false).length;
      let tail = "";
      if (worse && !better) tail = " रकमों के सभी बदलाव आपके लिए बदतर लगते हैं।";
      else if (worse) tail = ` ${worse} बदलाव बदतर और ${better} बेहतर लगते हैं।`;
      else if (better) tail = " रकमों के बदलाव आपके लिए बेहतर लगते हैं।";
      if (c.risksAdded.length) tail += ` ${c.risksAdded.length} नई जोखिम वाली शर्तें।`;
      return parts.join(", ") + "।" + tail;
    },
  },
};
const useCV = () => CV[useUiLang()];

export interface Side {
  text: string;
  name: string;
}

type Result = { comparison: Comparison; masked: number; before: string; after: string };

export function CompareView() {
  const L = useCV();
  const [before, setBefore] = useState<Side>({ text: "", name: "" });
  const [after, setAfter] = useState<Side>({ text: "", name: "" });
  const [result, setResult] = useState<Result | null>(null);

  const run = (b: Side, a: Side) => {
    if (b.text.trim().length < 40 || a.text.trim().length < 40) {
      toast.error(L.needBoth);
      return;
    }
    const rb = redact(b.text);
    const ra = redact(a.text);
    const comparison = compareDocuments(rb.text, ra.text, analyzeWithRules(rb.text), analyzeWithRules(ra.text));
    setResult({
      comparison,
      masked: rb.redactions.length + ra.redactions.length,
      before: b.name || L.older,
      after: a.name || L.newer,
    });
    window.scrollTo({ top: 0 });
  };

  const trySample = () => {
    const b = { text: COMPARE_SAMPLE.before.text, name: COMPARE_SAMPLE.before.name };
    const a = { text: COMPARE_SAMPLE.after.text, name: COMPARE_SAMPLE.after.name };
    setBefore(b);
    setAfter(a);
    run(b, a);
  };

  if (result) return <CompareResult result={result} onBack={() => setResult(null)} />;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="space-y-2 text-center">
        <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">{L.title}</h1>
        <p className="mx-auto max-w-xl text-muted-foreground text-pretty">
          {L.intro}
        </p>
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <SideInput label={L.older} side={before} onChange={setBefore} />
        <SideInput label={L.newer} side={after} onChange={setAfter} />
      </div>
      <div className="mt-5 flex flex-col items-center gap-3">
        <div className="flex flex-wrap justify-center gap-2">
          <Button size="lg" onClick={() => run(before, after)}>
            <GitCompareArrows aria-hidden /> {L.compare}
          </Button>
          <Button size="lg" variant="outline" onClick={trySample}>
            <Sparkles aria-hidden /> {L.sample}
          </Button>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Lock className="size-3" aria-hidden /> {L.local}
        </p>
      </div>
    </div>
  );
}

export function SideInput({ label, side, onChange }: { label: string; side: Side; onChange: (s: Side) => void }) {
  const L = useCV();
  const fileRef = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const read = async (file?: File | null) => {
    if (!file) return;
    setReading(true);
    try {
      const r = await ingestFile(file);
      onChange({ text: r.text, name: file.name });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : L.readFail);
    } finally {
      setReading(false);
    }
  };
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="font-medium">{label}</p>
        <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()} disabled={reading}>
          {reading ? <Loader2 className="animate-spin" aria-hidden /> : <FileUp aria-hidden />} {reading ? L.reading : L.file}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => {
            read(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      {side.name && <p className="truncate text-xs text-muted-foreground">{side.name}</p>}
      <Textarea
        value={side.text}
        onChange={(e) => onChange({ text: e.target.value, name: side.name })}
        placeholder={L.pastePh}
        className="min-h-56 flex-1 resize-y font-mono text-xs leading-relaxed"
        aria-label={label}
      />
    </div>
  );
}

function CompareResult({ result, onBack }: { result: Result; onBack: () => void }) {
  const L = useCV();
  const c = result.comparison;
  const numberRows = c.changed.filter((x) => x.numbers.length);
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft aria-hidden /> {L.edit}
        </Button>
        <p className="text-xs text-muted-foreground">
          {L.masked(result.masked)}
        </p>
      </div>

      <header className="space-y-3">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          {result.before} <ArrowRight className="size-3.5" aria-hidden /> {result.after}
        </p>
        <h1 className="font-serif text-3xl leading-tight tracking-tight text-balance sm:text-4xl">{L.headline ? L.headline(c) : compareHeadline(c)}</h1>
        <dl className="flex flex-wrap gap-px overflow-hidden rounded-xl border border-border bg-border">
          <Stat label={L.changed} value={c.changed.length} />
          <Stat label={L.added} value={c.added.length} />
          <Stat label={L.removed} value={c.removed.length} />
          <Stat label={L.unchanged} value={c.unchanged} />
          <Stat label={L.newRisks} value={c.risksAdded.length} tone={c.risksAdded.length ? "bad" : undefined} />
        </dl>
      </header>

      {numberRows.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-serif text-2xl">{L.numbers}</h2>
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {numberRows.flatMap((x, i) =>
              x.numbers.map((n, k) => (
                <li key={`${i}-${k}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground" title={x.after.text}>
                    {clauseName(x)}
                  </span>
                  <span className="flex items-center gap-2 font-mono text-sm tabular-nums">
                    <span className="text-muted-foreground line-through">{n.before}</span>
                    <ArrowRight className="size-3.5 text-muted-foreground" aria-hidden />
                    <span className="font-medium">{n.after}</span>
                  </span>
                  <Verdict worse={x.worse} />
                </li>
              )),
            )}
          </ul>
        </section>
      )}

      {(c.risksAdded.length > 0 || c.risksRemoved.length > 0) && (
        <section className="space-y-3">
          <h2 className="font-serif text-2xl">{L.risky}</h2>
          <ul className="space-y-2">
            {c.risksAdded.map((r) => (
              <li key={r.id} className="rounded-lg border border-risk-high/30 bg-risk-high/[0.06] p-3.5">
                <p className="flex items-center gap-2 font-medium">
                  <ShieldAlert className="size-4 text-risk-high" aria-hidden /> {L.newRisk} {r.title}
                </p>
                <p className="mt-1 text-sm text-pretty">{r.explanation}</p>
              </li>
            ))}
            {c.risksRemoved.map((r) => (
              <li key={r.id} className="rounded-lg border border-safe/30 bg-safe/[0.06] p-3.5">
                <p className="flex items-center gap-2 font-medium">
                  <ShieldCheck className="size-4 text-safe" aria-hidden /> {L.gone} {r.title}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {c.dates.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-serif text-2xl">{L.dates}</h2>
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {c.dates.map((d) => (
              <li key={d.label} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                <span>{d.label}</span>
                <span className="flex items-center gap-2">
                  <span className="text-muted-foreground">{d.before ? formatDate(d.before) : L.none}</span>
                  <ArrowRight className="size-3.5 text-muted-foreground" aria-hidden />
                  <span className="font-medium">{d.after ? formatDate(d.after) : L.none}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {c.changed.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-serif text-2xl">{L.wording}</h2>
          <ul className="space-y-2">
            {c.changed.map((x, i) => (
              <li key={i} className="rounded-lg border border-border bg-card p-4 text-[15px] leading-relaxed">
                <TokenLine clause={x} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {c.added.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-serif text-2xl">{L.addedTitle}</h2>
          <ul className="space-y-2">
            {c.added.map((s) => (
              <li key={s.start} className="flex gap-2.5 rounded-lg border border-primary/25 bg-primary/[0.04] p-3.5 text-sm">
                <Plus className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden /> {s.text}
              </li>
            ))}
          </ul>
        </section>
      )}

      {c.removed.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-serif text-2xl">{L.removedTitle}</h2>
          <ul className="space-y-2">
            {c.removed.map((s) => (
              <li key={s.start} className="flex gap-2.5 rounded-lg border border-border bg-muted/40 p-3.5 text-sm text-muted-foreground">
                <Minus className="mt-0.5 size-4 shrink-0" aria-hidden /> <span className="line-through">{s.text}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="border-t border-border pt-4 text-xs text-muted-foreground">
        {L.foot}
      </p>
    </div>
  );
}

function clauseName(x: ChangedClause): string {
  const head = x.after.text.match(/^\s*(?:\d+\.\s*)?([A-Z][A-Z &]{2,})\./);
  if (head) return head[1].charAt(0) + head[1].slice(1).toLowerCase();
  return x.after.text.length > 70 ? x.after.text.slice(0, 69) + "…" : x.after.text;
}

function TokenLine({ clause }: { clause: ChangedClause }) {
  return (
    <p>
      {clause.tokens.map((t, i) => (
        <span key={i}>
          {i > 0 && !/^[)\].,;:!?]/.test(t.text) && !/^[(\[]$/.test(clause.tokens[i - 1].text) && " "}
          <span
            className={cn(
              t.op === "add" && "rounded-sm bg-highlight/70 px-0.5 font-medium",
              t.op === "del" && "text-risk-high/80 line-through decoration-risk-high/60",
            )}
          >
            {t.text}
          </span>
        </span>
      ))}
    </p>
  );
}

function Verdict({ worse }: { worse: boolean | null }) {
  const L = useCV();
  if (worse === null) return <span className="w-24 text-right text-xs text-muted-foreground">{L.verdictChanged}</span>;
  return worse ? (
    <span className="flex w-24 items-center justify-end gap-1 text-xs font-medium text-risk-high">
      <TrendingUp className="size-3.5" aria-hidden /> {L.worse}
    </span>
  ) : (
    <span className="flex w-24 items-center justify-end gap-1 text-xs font-medium text-safe">
      <TrendingDown className="size-3.5" aria-hidden /> {L.better}
    </span>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: "bad" }) {
  return (
    <div className="min-w-[7rem] flex-1 bg-card px-4 py-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("mt-0.5 font-serif text-2xl", tone === "bad" && "text-risk-high")}>{value}</dd>
    </div>
  );
}
