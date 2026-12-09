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

export function saveReport(session: AnalysisSession): string {
  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  try {
    sessionStorage.setItem(PREFIX + id, JSON.stringify(session));
  } catch {
    // Storage full: drop older reports and try once more.
    for (const k of Object.keys(sessionStorage)) if (k.startsWith(PREFIX)) sessionStorage.removeItem(k);
    sessionStorage.setItem(PREFIX + id, JSON.stringify(session));
  }
  return id;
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
