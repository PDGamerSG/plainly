"use client";

import type { AnalysisSession } from "./workspace";

/** Tabs that need a model or external API (Ask, Reply letter, Check the math). */
export const EXTRA_TABS: { value: string; label: string }[] = [];

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function ReportExtras(props: { session: AnalysisSession }) {
  return null;
}
