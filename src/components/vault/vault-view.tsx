"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Archive, ArchiveX, CalendarPlus, FileText, ShieldAlert, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { loadVault, mergeIntoVault, removeFromVault, type VaultEntry } from "@/lib/client/vault";
import { loadExamples } from "@/lib/client/examples";
import { daysBetween, todayIso } from "@/lib/analysis";
import { formatDate } from "@/lib/analysis/extract";
import { buildIcs, downloadFile } from "@/lib/ics";
import { BackupControls } from "./backup-controls";
import { PageHeading } from "@/components/app-shell/app-sidebar";
import { useUiLang } from "@/lib/i18n";
import { formatMoney } from "@/lib/analysis";

const VV = {
  en: {
    back: "Back to vault", noDates: "No upcoming dates to export.", exported: "Calendar file downloaded with every upcoming date.",
    kicker: "Saved on this device", title: "Your vault", sub: "Saved documents and every date that matters, in one place. Stored only in this browser; back it up to move it.",
    exportAll: "Export all dates", add: "Add a document", empty: "Nothing saved yet",
    emptySub: "Analyze a document and press Save. Its deadlines will show up here as a single timeline.", sample: "Try a sample",
    coming: "Coming up", noUpcoming: "No upcoming dates.", day: "day", days: "days", docs: "Documents",
    scam: "Likely scam", important: "important", saved: "Saved", removed: "Removed from vault", remove: "Remove",
    examples: "Load example documents", loaded: "Six example documents added. Remove them any time.", example: "example",
    statuses: { paid: "Paid", disputed: "Disputed", done: "Done" },
    owed: "Total asked for", soon: "Deadlines in 30 days", flags: "Important flags", scams: "Scams caught",
  },
  hi: {
    back: "मेरे दस्तावेज़ों पर लौटें", noDates: "आगे की कोई तारीख नहीं है।", exported: "सभी आने वाली तारीखों वाली कैलेंडर फ़ाइल डाउनलोड हो गई।",
    kicker: "इसी डिवाइस पर सेव", title: "मेरे दस्तावेज़", sub: "सेव किए दस्तावेज़ और हर ज़रूरी तारीख, एक ही जगह। सिर्फ़ इसी ब्राउज़र में रखे जाते हैं; दूसरे फ़ोन पर ले जाने के लिए बैकअप लें।",
    exportAll: "सभी तारीखें कैलेंडर में", add: "दस्तावेज़ जोड़ें", empty: "अभी कुछ सेव नहीं है",
    emptySub: "कोई दस्तावेज़ समझें और “सेव करें” दबाएँ। उसकी सारी तारीखें यहाँ एक साथ दिखेंगी।", sample: "नमूना देखें",
    coming: "आने वाली तारीखें", noUpcoming: "आगे कोई तारीख नहीं।", day: "दिन", days: "दिन", docs: "दस्तावेज़",
    scam: "शायद धोखाधड़ी", important: "ज़रूरी", saved: "सेव", removed: "हटा दिया गया", remove: "हटाएँ",
    examples: "उदाहरण दस्तावेज़ जोड़ें", loaded: "छह उदाहरण दस्तावेज़ जोड़े गए। जब चाहें हटा दें।", example: "उदाहरण",
    statuses: { paid: "भुगतान हुआ", disputed: "आपत्ति की", done: "पूरा" },
    owed: "कुल माँगी गई रकम", soon: "30 दिन में आख़िरी तारीखें", flags: "ज़रूरी चेतावनियाँ", scams: "पकड़े गए धोखे",
  },
};

const EMPTY: VaultEntry[] = [];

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
    <div>
      <PageHeading
        kicker={L.kicker}
        icon={Archive}
        title={L.title}
        subtitle={L.sub}
        actions={
          <>
            <BackupControls entries={entries} />
            <Button variant="outline" size="lg" onClick={exportAll}>
              <CalendarPlus aria-hidden /> {L.exportAll}
            </Button>
            <Link href="/app" className={buttonVariants({ size: "lg" })}>
              {L.add}
            </Link>
          </>
        }
      />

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
            <h2 id="upcoming" className="text-[15px] font-semibold tracking-tight">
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
                        onClick={() => router.push(`/report/${e.id}?from=vault`)}
                        className="flex w-full items-center gap-4 rounded-lg border border-border bg-card p-3 text-left hover:border-brand/40"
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
            <h2 id="docs" className="text-[15px] font-semibold tracking-tight">
              {L.docs} ({entries.length})
            </h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {entries.map((e) => {
                const high = e.analysis.risks.filter((r) => r.severity === "high").length;
                return (
                  <li key={e.id} className="group relative rounded-xl border border-border bg-card p-4 hover:border-brand/40">
                    <button onClick={() => router.push(`/report/${e.id}?from=vault`)} className="block w-full text-left">
                      <FileText className="size-5 text-brand" aria-hidden />
                      <p className="mt-3 line-clamp-2 font-medium">{e.analysis.title}</p>
                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{e.analysis.bottomLine}</p>
                      <div className="mt-3 flex flex-wrap gap-2 text-xs">
                        {e.analysis.scam.verdict === "likely_scam" && (
                          <span className="inline-flex items-center gap-1 rounded bg-risk-high/10 px-1.5 py-0.5 text-risk-high">
                            <ShieldAlert className="size-3" /> {L.scam}
                          </span>
                        )}
                        {e.status && e.status !== "open" && (
                          <span className="rounded bg-foreground px-1.5 py-0.5 text-background">{L.statuses[e.status]}</span>
                        )}
                        {high > 0 && e.status !== "paid" && e.status !== "done" && <span className="rounded bg-risk-high/10 px-1.5 py-0.5 text-risk-high">{high} {L.important}</span>}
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
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border lg:grid-cols-4">
      {tiles.map((t) => (
        <div key={t.label} className="flex flex-col-reverse justify-end bg-card px-5 py-5">
          <dd className={cn("figure mt-2 text-[clamp(1.3rem,1.8vw,1.65rem)] leading-tight", t.tone)}>{t.value}</dd>
          <dt className="text-[13px] text-muted-foreground">{t.label}</dt>
        </div>
      ))}
    </dl>
  );
}
