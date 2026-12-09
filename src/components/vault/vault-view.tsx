"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArchiveX, CalendarPlus, FileText, ShieldAlert, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { loadVault, mergeIntoVault, removeFromVault, type VaultEntry } from "@/lib/client/vault";
import { analyzeWithRules, redact } from "@/lib/analysis";
import { getSample } from "@/lib/samples";
import { daysBetween, todayIso } from "@/lib/analysis";
import { formatDate } from "@/lib/analysis/extract";
import { buildIcs, downloadFile } from "@/lib/ics";
import { BackupControls } from "./backup-controls";
import { useUiLang } from "@/lib/i18n";
import { formatMoney } from "@/lib/analysis";

const VV = {
  en: {
    back: "Back to vault", noDates: "No upcoming dates to export.", exported: "Calendar file downloaded with every upcoming date.",
    title: "Your vault", sub: "Saved documents and every date that matters, in one place. Stored only in this browser; back it up to move it.",
    exportAll: "Export all dates", add: "Add a document", empty: "Nothing saved yet",
    emptySub: "Analyze a document and press Save. Its deadlines will show up here as a single timeline.", sample: "Try a sample",
    coming: "Coming up", noUpcoming: "No upcoming dates.", day: "day", days: "days", docs: "Documents",
    scam: "Likely scam", important: "important", saved: "Saved", removed: "Removed from vault", remove: "Remove",
    examples: "Load example documents", loaded: "Four example documents added. Remove them any time.", example: "example",
    owed: "Total asked for", soon: "Deadlines in 30 days", flags: "Important flags", scams: "Scams caught",
  },
  hi: {
    back: "मेरे दस्तावेज़ों पर लौटें", noDates: "आगे की कोई तारीख नहीं है।", exported: "सभी आने वाली तारीखों वाली कैलेंडर फ़ाइल डाउनलोड हो गई।",
    title: "मेरे दस्तावेज़", sub: "सेव किए दस्तावेज़ और हर ज़रूरी तारीख, एक ही जगह। सिर्फ़ इसी ब्राउज़र में रखे जाते हैं; दूसरे फ़ोन पर ले जाने के लिए बैकअप लें।",
    exportAll: "सभी तारीखें कैलेंडर में", add: "दस्तावेज़ जोड़ें", empty: "अभी कुछ सेव नहीं है",
    emptySub: "कोई दस्तावेज़ समझें और “सेव करें” दबाएँ। उसकी सारी तारीखें यहाँ एक साथ दिखेंगी।", sample: "नमूना देखें",
    coming: "आने वाली तारीखें", noUpcoming: "आगे कोई तारीख नहीं।", day: "दिन", days: "दिन", docs: "दस्तावेज़",
    scam: "शायद धोखाधड़ी", important: "ज़रूरी", saved: "सेव", removed: "हटा दिया गया", remove: "हटाएँ",
    examples: "उदाहरण दस्तावेज़ जोड़ें", loaded: "चार उदाहरण दस्तावेज़ जोड़े गए। जब चाहें हटा दें।", example: "उदाहरण",
    owed: "कुल माँगी गई रकम", soon: "30 दिन में आख़िरी तारीखें", flags: "ज़रूरी चेतावनियाँ", scams: "पकड़े गए धोखे",
  },
};

const EMPTY: VaultEntry[] = [];

/** Fictional documents that show what a filled vault looks like. Analyzed locally with the rules engine. */
const EXAMPLE_IDS = ["medical-bill", "lease", "tax-notice", "gym-contract"];
function loadExamples(label: string) {
  const now = Date.now();
  const entries: VaultEntry[] = EXAMPLE_IDS.flatMap((id, i) => {
    const sample = getSample(id);
    if (!sample) return [];
    const r = redact(sample.text);
    return [{ id: `example-${id}`, savedAt: new Date(now - i * 60_000).toISOString(), fileName: `${sample.title} (${label})`, text: r.text, analysis: analyzeWithRules(r.text, { redactionCount: r.redactions.length }) }];
  });
  mergeIntoVault(entries);
}
let cache: { raw: string | null; entries: VaultEntry[] } = { raw: null, entries: EMPTY };

function subscribe(cb: () => void) {
  window.addEventListener("plainly:vault", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("plainly:vault", cb);
    window.removeEventListener("storage", cb);
  };
}
function snapshot(): VaultEntry[] {
  const raw = window.localStorage.getItem("plainly.vault.v1");
  if (raw !== cache.raw) cache = { raw, entries: loadVault() };
  return cache.entries;
}

export function VaultView() {
  const entries = useSyncExternalStore(subscribe, snapshot, () => EMPTY);
  const L = VV[useUiLang()];
  const router = useRouter();
  const today = todayIso();

  const timeline = useMemo(
    () =>
      entries
        .flatMap((e) => e.analysis.deadlines.map((d) => ({ d, e })))
        .filter(({ d }) => d.date >= today)
        .sort((x, y) => x.d.date.localeCompare(y.d.date)),
    [entries, today],
  );

  const exportAll = () => {
    if (!timeline.length) return toast.info(L.noDates);
    downloadFile("plainly-all-deadlines.ics", buildIcs(timeline.map(({ d, e }) => ({ deadline: d, docTitle: e.analysis.title }))), "text/calendar");
    toast.success(L.exported);
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl tracking-tight">{L.title}</h1>
          <p className="mt-1 text-muted-foreground">{L.sub}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <BackupControls entries={entries} />
          <Button variant="outline" onClick={exportAll}>
            <CalendarPlus aria-hidden /> {L.exportAll}
          </Button>
          <Link href="/app" className={buttonVariants()}>
            {L.add}
          </Link>
        </div>
      </div>

      {entries.length > 0 && <VaultStats entries={entries} today={today} labels={L} />}

      {entries.length === 0 ? (
        <div className="mt-12 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border py-16 text-center">
          <ArchiveX className="size-8 text-muted-foreground" aria-hidden />
          <p className="font-medium">{L.empty}</p>
          <p className="max-w-sm text-sm text-muted-foreground">{L.emptySub}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Button
              onClick={() => {
                loadExamples(L.example);
                toast.success(L.loaded);
              }}
            >
              {L.examples}
            </Button>
            <Link href="/app?sample=tax-notice" className={cn(buttonVariants({ variant: "outline" }))}>
              {L.sample}
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_1.3fr]">
          <section aria-labelledby="upcoming">
            <h2 id="upcoming" className="text-sm font-medium tracking-wide text-muted-foreground uppercase">
              {L.coming}
            </h2>
            {timeline.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">{L.noUpcoming}</p>
            ) : (
              <ol className="mt-4 space-y-2">
                {timeline.map(({ d, e }) => {
                  const days = daysBetween(today, d.date);
                  return (
                    <li key={`${e.id}-${d.id}`}>
                      <button
                        onClick={() => router.push(`/report/${e.id}`)}
                        className="flex w-full items-center gap-4 rounded-lg border border-border bg-card p-3 text-left hover:border-primary/40"
                      >
                        <div className={cn("w-14 shrink-0 text-center", days <= 14 ? "text-risk-high" : "text-foreground")}>
                          <p className="font-mono text-xl leading-none tabular-nums">{days}</p>
                          <p className="text-[10px] text-muted-foreground uppercase">{days === 1 ? L.day : L.days}</p>
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{d.label.replace(/ \(.*\)$/, "")}</p>
                          <p className="truncate text-sm text-muted-foreground">
                            {formatDate(d.date)} · {e.analysis.title}
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <section aria-labelledby="docs">
            <h2 id="docs" className="text-sm font-medium tracking-wide text-muted-foreground uppercase">
              {L.docs} ({entries.length})
            </h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {entries.map((e) => {
                const high = e.analysis.risks.filter((r) => r.severity === "high").length;
                return (
                  <li key={e.id} className="group relative rounded-xl border border-border bg-card p-4 hover:border-primary/40">
                    <button onClick={() => router.push(`/report/${e.id}`)} className="block w-full text-left">
                      <FileText className="size-5 text-primary" aria-hidden />
                      <p className="mt-3 line-clamp-2 font-medium">{e.analysis.title}</p>
                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{e.analysis.bottomLine}</p>
                      <div className="mt-3 flex flex-wrap gap-2 text-xs">
                        {e.analysis.scam.verdict === "likely_scam" && (
                          <span className="inline-flex items-center gap-1 rounded bg-risk-high/10 px-1.5 py-0.5 text-risk-high">
                            <ShieldAlert className="size-3" /> {L.scam}
                          </span>
                        )}
                        {high > 0 && <span className="rounded bg-risk-high/10 px-1.5 py-0.5 text-risk-high">{high} {L.important}</span>}
                        <span className="rounded bg-muted px-1.5 py-0.5 text-muted-foreground">
                          {L.saved} {new Date(e.savedAt).toLocaleDateString()}
                        </span>
                      </div>
                    </button>
                    <button
                      onClick={() => {
                        removeFromVault(e.id);
                        toast.success(L.removed);
                      }}
                      className="absolute top-3 right-3 rounded p-1 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:bg-muted hover:text-foreground focus:opacity-100"
                      aria-label={`${L.remove} ${e.analysis.title}`}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}

function VaultStats({ entries, today, labels }: { entries: VaultEntry[]; today: string; labels: { owed: string; soon: string; flags: string; scams: string } }) {
  // Amount due per document, summed per currency.
  const owed = new Map<string, number>();
  for (const e of entries) {
    const due = e.analysis.money.filter((m) => m.kind === "due" && m.currency !== "%");
    if (!due.length) continue;
    const top = due.reduce((a, b) => (b.amount > a.amount ? b : a));
    owed.set(top.currency, (owed.get(top.currency) ?? 0) + top.amount);
  }
  const soon = entries.flatMap((e) => e.analysis.deadlines).filter((d) => d.date >= today && daysBetween(today, d.date) <= 30).length;
  const flags = entries.reduce((n, e) => n + e.analysis.risks.filter((r) => r.severity === "high").length, 0);
  const scams = entries.filter((e) => e.analysis.scam.verdict === "likely_scam").length;
  const tiles = [
    { label: labels.owed, value: owed.size ? [...owed].map(([c, v]) => formatMoney(v, c)).join(" + ") : "0", tone: "" },
    { label: labels.soon, value: String(soon), tone: soon ? "text-risk-high" : "" },
    { label: labels.flags, value: String(flags), tone: flags ? "text-risk-medium" : "" },
    { label: labels.scams, value: String(scams), tone: scams ? "text-risk-high" : "" },
  ];
  return (
    <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border lg:grid-cols-4">
      {tiles.map((t) => (
        <div key={t.label} className="bg-card px-4 py-4">
          <dd className={cn("font-serif text-3xl tracking-tight tabular-nums", t.tone)}>{t.value}</dd>
          <dt className="mt-1 text-sm text-muted-foreground">{t.label}</dt>
        </div>
      ))}
    </dl>
  );
}
