"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArchiveX, CalendarPlus, FileText, ShieldAlert, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { loadVault, removeFromVault, type VaultEntry } from "@/lib/client/vault";
import { daysBetween, todayIso, type Evidence } from "@/lib/analysis";
import { formatDate } from "@/lib/analysis/extract";
import { buildIcs, downloadFile } from "@/lib/ics";
import { Report } from "@/components/analyzer/report";
import { DocumentView } from "@/components/analyzer/document-view";
import type { AnalysisSession } from "@/components/analyzer/workspace";
import { BackupControls } from "./backup-controls";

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
  const [openId, setOpenId] = useState<string | null>(null);
  const [active, setActive] = useState<Evidence | null>(null);
  const today = todayIso();

  const timeline = useMemo(
    () =>
      entries
        .flatMap((e) => e.analysis.deadlines.map((d) => ({ d, e })))
        .filter(({ d }) => d.date >= today)
        .sort((x, y) => x.d.date.localeCompare(y.d.date)),
    [entries, today],
  );

  const open = entries.find((e) => e.id === openId);
  if (open) {
    const session: AnalysisSession = {
      analysis: open.analysis,
      text: open.text,
      redactions: [],
      fileName: open.fileName,
      options: { language: open.analysis.language, readingLevel: open.analysis.readingLevel, useAi: true },
    };
    return (
      <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Report
          session={session}
          onReset={() => {
            setOpenId(null);
            setActive(null);
          }}
          resetLabel="Back to vault"
          fromVault
          onFocusEvidence={setActive}
          activeEvidence={active}
        />
        <DocumentView session={session} active={active} onClear={() => setActive(null)} />
      </div>
    );
  }

  const exportAll = () => {
    if (!timeline.length) return toast.info("No upcoming dates to export.");
    downloadFile("plainly-all-deadlines.ics", buildIcs(timeline.map(({ d, e }) => ({ deadline: d, docTitle: e.analysis.title }))), "text/calendar");
    toast.success("Calendar file downloaded with every upcoming date.");
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl tracking-tight">Your vault</h1>
          <p className="mt-1 text-muted-foreground">Saved documents and every date that matters, in one place. Stored only in this browser; back it up to move it.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <BackupControls entries={entries} />
          <Button variant="outline" onClick={exportAll}>
            <CalendarPlus aria-hidden /> Export all dates
          </Button>
          <Link href="/app" className={buttonVariants()}>
            Add a document
          </Link>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="mt-12 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border py-16 text-center">
          <ArchiveX className="size-8 text-muted-foreground" aria-hidden />
          <p className="font-medium">Nothing saved yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">Analyze a document and press Save. Its deadlines will show up here as a single timeline.</p>
          <Link href="/app?sample=tax-notice" className={cn(buttonVariants({ variant: "outline" }), "mt-2")}>
            Try a sample
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_1.3fr]">
          <section aria-labelledby="upcoming">
            <h2 id="upcoming" className="text-sm font-medium tracking-wide text-muted-foreground uppercase">
              Coming up
            </h2>
            {timeline.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">No upcoming dates.</p>
            ) : (
              <ol className="mt-4 space-y-2">
                {timeline.map(({ d, e }) => {
                  const days = daysBetween(today, d.date);
                  return (
                    <li key={`${e.id}-${d.id}`}>
                      <button
                        onClick={() => setOpenId(e.id)}
                        className="flex w-full items-center gap-4 rounded-lg border border-border bg-card p-3 text-left hover:border-primary/40"
                      >
                        <div className={cn("w-14 shrink-0 text-center", days <= 14 ? "text-risk-high" : "text-foreground")}>
                          <p className="font-mono text-xl leading-none tabular-nums">{days}</p>
                          <p className="text-[10px] text-muted-foreground uppercase">{days === 1 ? "day" : "days"}</p>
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
              Documents ({entries.length})
            </h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {entries.map((e) => {
                const high = e.analysis.risks.filter((r) => r.severity === "high").length;
                return (
                  <li key={e.id} className="group relative rounded-xl border border-border bg-card p-4 hover:border-primary/40">
                    <button onClick={() => setOpenId(e.id)} className="block w-full text-left">
                      <FileText className="size-5 text-primary" aria-hidden />
                      <p className="mt-3 line-clamp-2 font-medium">{e.analysis.title}</p>
                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{e.analysis.bottomLine}</p>
                      <div className="mt-3 flex flex-wrap gap-2 text-xs">
                        {e.analysis.scam.verdict === "likely_scam" && (
                          <span className="inline-flex items-center gap-1 rounded bg-risk-high/10 px-1.5 py-0.5 text-risk-high">
                            <ShieldAlert className="size-3" /> Likely scam
                          </span>
                        )}
                        {high > 0 && <span className="rounded bg-risk-high/10 px-1.5 py-0.5 text-risk-high">{high} important</span>}
                        <span className="rounded bg-muted px-1.5 py-0.5 text-muted-foreground">
                          Saved {new Date(e.savedAt).toLocaleDateString()}
                        </span>
                      </div>
                    </button>
                    <button
                      onClick={() => {
                        removeFromVault(e.id);
                        toast.success("Removed from vault");
                      }}
                      className="absolute top-3 right-3 rounded p-1 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:bg-muted hover:text-foreground focus:opacity-100"
                      aria-label={`Remove ${e.analysis.title}`}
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
