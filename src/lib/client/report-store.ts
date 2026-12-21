"use client";

import type { AnalysisSession } from "@/components/analyzer/workspace";
import { loadVault } from "./vault";

/**
 * Reports live in sessionStorage: they survive a reload and the back button
 * but disappear when the tab closes, because they include the masked text
 * and, for phone-number fingerprints, the original masked values. Saved
 * documents come from the vault instead.
 */
const PREFIX = "plainly.report.";
const INDEX = "plainly.reports.index";

export interface RecentReport {
  id: string;
  title: string;
  at: string;
  verdict: string;
  high: number;
}

/** Reports made in this tab, newest first. Returns the raw string so it can be a store snapshot. */
export function readRecentRaw(): string {
  return sessionStorage.getItem(INDEX) ?? "[]";
}

export function saveReport(session: AnalysisSession): string {
  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  try {
    sessionStorage.setItem(PREFIX + id, JSON.stringify(session));
  } catch {
    // Storage full: drop older reports and try once more.
    for (const k of Object.keys(sessionStorage)) if (k.startsWith(PREFIX)) sessionStorage.removeItem(k);
    sessionStorage.setItem(PREFIX + id, JSON.stringify(session));
  }
  const recent: RecentReport[] = JSON.parse(readRecentRaw());
  const entry: RecentReport = {
    id,
    title: session.analysis.title,
    at: new Date().toISOString(),
    verdict: session.analysis.scam.verdict,
    high: session.analysis.risks.filter((r) => r.severity === "high").length,
  };
  sessionStorage.setItem(INDEX, JSON.stringify([entry, ...recent.filter((r) => sessionStorage.getItem(PREFIX + r.id))].slice(0, 8)));
  return id;
}

const CHANGED = "plainly:report";

/** Calls back when a report in this tab is replaced, for example when the AI version arrives. */
export function subscribeReports(cb: () => void): () => void {
  window.addEventListener(CHANGED, cb);
  return () => window.removeEventListener(CHANGED, cb);
}

/** Replaces a report made in this tab, keeping its id. A report that was already dropped stays dropped. */
export function updateReport(id: string, session: AnalysisSession) {
  if (!sessionStorage.getItem(PREFIX + id)) return;
  sessionStorage.setItem(PREFIX + id, JSON.stringify(session));
  const recent: RecentReport[] = JSON.parse(readRecentRaw());
  const high = session.analysis.risks.filter((r) => r.severity === "high").length;
  sessionStorage.setItem(
    INDEX,
    JSON.stringify(recent.map((r) => (r.id === id ? { ...r, title: session.analysis.title, verdict: session.analysis.scam.verdict, high } : r))),
  );
  window.dispatchEvent(new Event(CHANGED));
}

/** Raw JSON for a report id, from this tab's reports or the vault. Stable strings, so it works as a store snapshot. */
export function readReportRaw(id: string): string | null {
  const own = sessionStorage.getItem(PREFIX + id);
  if (own) return own;
  const entry = loadVault().find((e) => e.id === id);
  if (!entry) return null;
  const cacheKey = `${PREFIX}vault.${id}.${entry.savedAt}`;
  const cached = sessionStorage.getItem(cacheKey);
  if (cached) return cached;
  const session: AnalysisSession & { fromVault: true } = {
    analysis: entry.analysis,
    text: entry.text,
    redactions: [],
    fileName: entry.fileName,
    options: { language: entry.analysis.language, readingLevel: entry.analysis.readingLevel, useAi: true },
    fromVault: true,
  };
  const raw = JSON.stringify(session);
  try {
    sessionStorage.setItem(cacheKey, raw);
  } catch {
    /* not cached; still returned */
  }
  return raw;
}
