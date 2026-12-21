"use client";

import { analyzeWithRules, redact, todayIso } from "@/lib/analysis";
import { getSample, sampleText } from "@/lib/samples";
import { mergeIntoVault, type VaultEntry } from "./vault";

/** Fictional documents that show what a filled vault looks like. Analyzed locally with the rules engine. */
export const EXAMPLE_IDS = ["medical-bill", "lease", "tax-notice", "gym-contract", "insurance-eob", "power-disconnection"];

export function loadExamples(label: string, ids: string[] = EXAMPLE_IDS) {
  const now = Date.now();
  const entries: VaultEntry[] = ids.flatMap((id, i) => {
    const sample = getSample(id);
    if (!sample) return [];
    const r = redact(sampleText(sample, todayIso()));
    return [
      {
        id: `example-${id}`,
        savedAt: new Date(now - i * 60_000).toISOString(),
        fileName: `${sample.title} (${label})`,
        text: r.text,
        analysis: analyzeWithRules(r.text, { redactionCount: r.redactions.length }),
      },
    ];
  });
  mergeIntoVault(entries);
  return entries.length;
}
