"use client";

import { useEffect, useState } from "react";
import { Flag, Loader2, Network, RotateCw, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { extractIndicators, type Indicator } from "@/lib/indicators";
import type { GraphMatch } from "@/lib/scam-graph";
import type { AnalysisSession } from "./workspace";
import { useStatus } from "./report-extras";
import { useUiLang } from "@/lib/i18n";

const CP = {
  en: {
    title: "Reported by other people",
    nothing: "No links, sender domains or phone numbers to check in this document.",
    checking: "Checking community reports…",
    lookupFail: "Could not check what other people reported. This says nothing about whether the message is safe.",
    retry: "Try again",
    none: (many: boolean, total?: number) =>
      `No one has reported ${many ? "these" : "this"} yet${total !== undefined ? ` (${total.toLocaleString()} reports so far)` : ""}. That does not mean it is safe.`,
    kind: { domain: "Link", email_domain: "Sender", phone: "Phone" } as Record<string, string>,
    reported: (n: number, when: string) => `was reported ${n === 1 ? "once" : `${n} times`}, most recently ${when}.`,
    related: "Seen in the same reports as",
    shares: (list: string) =>
      `Reporting shares only ${list} and the warning signs found. Phone numbers are sent as one-way fingerprints, never the number itself.`,
    done: "Reported",
    report: "Report to warn others",
    ok: "Reported. Others who get this message will be warned.",
    fail: "Could not send the report.",
  },
  hi: {
    title: "दूसरों ने भी शिकायत की है",
    nothing: "इस दस्तावेज़ में जाँचने के लिए कोई लिंक, भेजने वाले का डोमेन या फ़ोन नंबर नहीं है।",
    checking: "दूसरों की शिकायतें जाँची जा रही हैं…",
    lookupFail: "दूसरों की शिकायतें अभी जाँची नहीं जा सकीं। इससे यह पता नहीं चलता कि मैसेज सुरक्षित है या नहीं।",
    retry: "फिर कोशिश करें",
    none: (many: boolean, total?: number) =>
      `अभी तक किसी ने ${many ? "इनकी" : "इसकी"} शिकायत नहीं की${total !== undefined ? ` (अब तक ${total.toLocaleString()} शिकायतें)` : ""}। इसका मतलब यह नहीं कि यह सुरक्षित है।`,
    kind: { domain: "लिंक", email_domain: "भेजने वाला", phone: "फ़ोन" } as Record<string, string>,
    reported: (n: number, when: string) => `की ${n === 1 ? "एक बार" : `${n} बार`} शिकायत हुई, आखिरी बार ${when}।`,
    related: "इन्हीं शिकायतों में ये भी मिले:",
    shares: (list: string) => `शिकायत में सिर्फ़ ${list} और मिले चेतावनी-संकेत भेजे जाते हैं। फ़ोन नंबर एक-तरफ़ा कोड बनाकर भेजे जाते हैं, असली नंबर नहीं।`,
    done: "शिकायत हो गई",
    report: "शिकायत करें ताकि दूसरे बचें",
    ok: "शिकायत दर्ज हुई। यह मैसेज पाने वाले दूसरे लोगों को चेतावनी मिलेगी।",
    fail: "शिकायत नहीं भेजी जा सकी।",
  },
};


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
  const L = CP[useUiLang()];
  const a = session.analysis;
  const [indicators, setIndicators] = useState<Indicator[] | null>(null);
  const [matches, setMatches] = useState<GraphMatch[] | null>(null);
  const [stats, setStats] = useState<{ reports: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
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
          signal: AbortSignal.timeout(20_000),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        if (live) {
          setMatches(data.matches);
          setFailed(false);
          setStats(data.stats);
        }
      } catch {
        if (live) setFailed(true);
      }
    })();
    return () => {
      live = false;
    };
  }, [status?.scamGraph, session.text, session.redactions, attempt]);

  if (!status?.scamGraph || !indicators) return null;

  const report = async () => {
    setReporting(true);
    try {
      const res = await fetch("/api/scam-graph/report", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          text: session.text,
          phones: indicators.filter((i) => i.kind === "phone").map((i) => ({ key: i.key, display: i.display })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setReported(true);
      toast.success(L.ok);
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : L.fail);
    } finally {
      setReporting(false);
    }
  };

  const seen = matches?.filter((m) => m.reports > 0) ?? [];
  const canReport = a.scam.verdict !== "likely_safe" && indicators.length > 0 && !reported;

  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4">
      <h3 className="flex items-center gap-2 font-medium">
        <Users className="size-4 text-brand" aria-hidden /> {L.title}
      </h3>
      {indicators.length === 0 ? (
        <p className="text-sm text-muted-foreground">{L.nothing}</p>
      ) : failed ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <p className="max-w-md text-pretty">{L.lookupFail}</p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setFailed(false);
              setAttempt((n) => n + 1);
            }}
          >
            <RotateCw aria-hidden /> {L.retry}
          </Button>
        </div>
      ) : matches === null ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden /> {L.checking}
        </p>
      ) : seen.length === 0 ? (
        <p className="text-sm text-muted-foreground text-pretty">
          {L.none(indicators.length > 1, stats?.reports)}
        </p>
      ) : (
        <ul className="space-y-2">
          {seen.map((m) => (
            <li key={m.key} className="rounded-lg border border-risk-high/30 bg-risk-high/[0.06] p-3 text-sm">
              <p className="text-pretty">
                <span className="font-medium">
                  {L.kind[m.kind] ?? ""} {m.display}
                </span>{" "}
                {L.reported(m.reports, ago(m.lastSeen))}
              </p>
              {m.related.length > 0 && (
                <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  <Network className="size-3.5" aria-hidden /> {L.related}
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
            {L.shares(indicators.map((i) => i.display).join(", "))}
          </p>
          <Button size="sm" variant={reported ? "outline" : "default"} onClick={report} disabled={reporting || reported}>
            {reporting ? <Loader2 className="animate-spin" aria-hidden /> : <Flag aria-hidden />} {reported ? L.done : L.report}
          </Button>
        </div>
      )}
    </section>
  );
}
