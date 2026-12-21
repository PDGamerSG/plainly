"use client";

import type { AnalysisSession } from "@/components/analyzer/workspace";
import type { InputOptions } from "@/components/analyzer/input-panel";
import { analyzeWithRules, redact, type Analysis } from "@/lib/analysis";
import { todayIso } from "@/lib/analysis/extract";
import { readReportRaw, updateReport } from "./report-store";
import { DONE_PREFIX } from "@/lib/doc-progress";
import { VaultSaveError, loadVault, replaceVaultAnalysis } from "./vault";

/**
 * Analysis happens in two steps. The rules engine runs in the browser and
 * gives a full report at once; the AI explanation is asked for in the
 * background and replaces the wording when it arrives. The dates, amounts
 * and scam score come from the same rules in both, so they do not change.
 */
export function analyzeOnDevice(raw: string, options: InputOptions, fileName?: string): AnalysisSession {
  const { text, redactions } = redact(raw);
  const analysis = analyzeWithRules(text, { redactionCount: redactions.length });
  return { analysis, text, redactions, fileName, options, pendingAi: options.useAi };
}

/** Asks the server for the AI version. Returns the session unchanged, marked `aiFailed`, when none can be had. */
export async function explainWithAi(session: AnalysisSession): Promise<AnalysisSession> {
  const done: AnalysisSession = { ...session, pendingAi: false };
  try {
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        text: session.text,
        redactionCount: session.redactions.length,
        language: session.options.language,
        readingLevel: session.options.readingLevel,
        useAi: true,
        today: todayIso(),
      }),
      signal: AbortSignal.timeout(75_000),
    });
    if (!res.ok) return { ...done, aiFailed: true };
    const data = (await res.json()) as { analysis: Analysis; text?: string; warning?: string };
    // With no AI provider set the server returns the same rules report, which is not a failure.
    return { ...done, analysis: data.analysis, text: data.text ?? session.text, aiFailed: Boolean(data.warning) };
  } catch {
    return { ...done, aiFailed: true };
  }
}

/** Asks again after a failure. */
export function retryAi(id: string) {
  const raw = readReportRaw(id);
  if (!raw) return;
  updateReport(id, { ...(JSON.parse(raw) as AnalysisSession), pendingAi: true, aiFailed: false });
  void finishReport(id);
}

const running = new Set<string>();

/** Finishes a report whose AI version is still missing. Safe to call twice, and after a reload. */
export async function finishReport(id: string): Promise<void> {
  if (running.has(id)) return;
  const raw = readReportRaw(id);
  if (!raw) return;
  const session = JSON.parse(raw) as AnalysisSession;
  if (!session.pendingAi) return;
  running.add(id);
  try {
    const next = await explainWithAi(session);
    // Someone already ticking the to-do list keeps that list; ticks are stored by position.
    if (JSON.parse(localStorage.getItem(DONE_PREFIX + id) ?? "[]").length) next.analysis = { ...next.analysis, actions: session.analysis.actions };
    updateReport(id, next);
    // Saved while the AI was still writing: bring the saved copy up to date too.
    if (loadVault().some((e) => e.id === id)) {
      try {
        replaceVaultAnalysis(id, next.analysis, next.text);
      } catch (e) {
        // No room for the longer wording: the saved copy keeps the rules version.
        if (!(e instanceof VaultSaveError)) throw e;
      }
    }
  } finally {
    running.delete(id);
  }
}
