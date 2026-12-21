import type { Analysis, Deadline, MoneyItem } from "@/lib/analysis/types";
import { amountDue, nextDeadline } from "@/lib/analysis/headline";
import { callScript } from "@/lib/call-script";

export interface SheetContent {
  title: string;
  bottomLine: string;
  scam: boolean;
  due?: MoneyItem;
  deadline?: Deadline;
  steps: string[];
  say?: string;
}

const RANK = { high: 0, medium: 1, low: 2 } as const;

/** What goes on the one-page sheet. A scam shows no amount or date, so nothing on the page invites a payment. */
export function sheetContent(a: Analysis, today: string, lang: "en" | "hi" = "en"): SheetContent {
  const scam = a.scam.verdict === "likely_scam";
  const steps = [...a.actions].sort((x, y) => RANK[x.priority] - RANK[y.priority]).slice(0, 3).map((s) => s.text);
  return {
    title: a.title,
    bottomLine: a.bottomLine,
    scam,
    due: scam ? undefined : amountDue(a),
    deadline: scam ? undefined : nextDeadline(a, today),
    steps,
    say: scam ? undefined : callScript(a, lang).find((s) => s.kind === "point")?.text,
  };
}
