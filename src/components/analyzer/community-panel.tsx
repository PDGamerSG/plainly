"use client";

import { useEffect, useState } from "react";
import { Flag, Loader2, Network, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { extractIndicators, type Indicator } from "@/lib/indicators";
import type { GraphMatch } from "@/lib/scam-graph";
import type { AnalysisSession } from "./workspace";
import { useStatus } from "./report-extras";

const KIND: Record<string, string> = { domain: "Link", email_domain: "Sender", phone: "Phone" };

function ago(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

/**
 * Checks the message's links, sender domains and (hashed) phone numbers
 * against reports from other Plainly users, stored as a graph in Neo4j.
 */
export function CommunityPanel({ session }: { session: AnalysisSession }) {
  const status = useStatus();
  const a = session.analysis;
  const [indicators, setIndicators] = useState<Indicator[] | null>(null);
  const [matches, setMatches] = useState<GraphMatch[] | null>(null);
  const [stats, setStats] = useState<{ reports: number } | null>(null);
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState(false);

  useEffect(() => {
    if (!status?.scamGraph) return;
    let live = true;
    (async () => {
      const ind = await extractIndicators(session.text, session.redactions);
      if (!live) return;
      setIndicators(ind);
      if (!ind.length) return setMatches([]);
      try {
        const res = await fetch("/api/scam-graph/lookup", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ keys: ind.map((i) => i.key) }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        if (live) {
          setMatches(data.matches);
          setStats(data.stats);
        }
      } catch {
        if (live) setMatches(null);
      }
    })();
    return () => {
      live = false;
    };
  }, [status?.scamGraph, session.text, session.redactions]);

  if (!status?.scamGraph || !indicators) return null;

  const report = async () => {
    setReporting(true);
    try {
      const res = await fetch("/api/scam-graph/report", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          indicators,
          signals: a.scam.signals.map((s) => s.id),
          verdict: a.scam.verdict,
          score: a.scam.score,
          docType: a.docType,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setReported(true);
      toast.success("Reported. Others who get this message will be warned.");
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : "Could not send the report.");
    } finally {
      setReporting(false);
    }
  };

  const seen = matches?.filter((m) => m.reports > 0) ?? [];
  const canReport = a.scam.verdict !== "likely_safe" && indicators.length > 0 && !reported;

  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4">
      <h3 className="flex items-center gap-2 font-medium">
        <Users className="size-4 text-primary" aria-hidden /> Reported by other people
      </h3>
      {indicators.length === 0 ? (
        <p className="text-sm text-muted-foreground">No links, sender domains or phone numbers to check in this document.</p>
      ) : matches === null ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Checking community reports…
        </p>
      ) : seen.length === 0 ? (
        <p className="text-sm text-muted-foreground text-pretty">
          No one has reported {indicators.length === 1 ? "this" : "these"} yet
          {stats ? ` (${stats.reports.toLocaleString()} reports so far)` : ""}. That does not mean it is safe.
        </p>
      ) : (
        <ul className="space-y-2">
          {seen.map((m) => (
            <li key={m.key} className="rounded-lg border border-risk-high/30 bg-risk-high/[0.06] p-3 text-sm">
              <p className="text-pretty">
                <span className="font-medium">
                  {KIND[m.kind] ?? "Item"} {m.display}
                </span>{" "}
                was reported {m.reports === 1 ? "once" : `${m.reports} times`}, most recently {ago(m.lastSeen)}.
              </p>
              {m.related.length > 0 && (
                <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  <Network className="size-3.5" aria-hidden /> Seen in the same reports as
                  {m.related.map((r) => (
                    <span key={r.display} className="rounded bg-background px-1.5 py-0.5 font-mono text-foreground">
                      {r.display}
                    </span>
                  ))}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      {(canReport || reported) && (
        <div className={cn("flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3")}>
          <p className="max-w-md text-xs text-muted-foreground text-pretty">
            Reporting shares only {indicators.map((i) => i.display).join(", ")} and the warning signs found. Phone numbers are sent as
            one-way fingerprints, never the number itself.
          </p>
          <Button size="sm" variant={reported ? "outline" : "default"} onClick={report} disabled={reporting || reported}>
            {reporting ? <Loader2 className="animate-spin" aria-hidden /> : <Flag aria-hidden />} {reported ? "Reported" : "Report to warn others"}
          </Button>
        </div>
      )}
    </section>
  );
}
