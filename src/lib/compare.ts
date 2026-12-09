/**
 * Compare two versions of a document: a lease and its renewal, last
 * year's policy and this year's, a contract before and after "updated
 * terms". Runs locally on masked text, with no model.
 */

import type { Analysis, Risk } from "@/lib/analysis";
import { segments, type Segment } from "@/lib/analysis/extract";

export type Token = { text: string; op: "same" | "add" | "del" };

export interface ChangedClause {
  before: Segment;
  after: Segment;
  tokens: Token[];
  /** Amounts or rates that differ, e.g. "$1,650.00 → $1,795.00". */
  numbers: { before: string; after: string }[];
  /** The change makes things worse for the reader, as far as the numbers show. */
  worse: boolean | null;
}

export interface Comparison {
  changed: ChangedClause[];
  added: Segment[];
  removed: Segment[];
  risksAdded: Risk[];
  risksRemoved: Risk[];
  dates: { label: string; before?: string; after?: string }[];
  unchanged: number;
  similarity: number;
}

const WORD = /[\p{L}\p{N}$€£₹%.,'/-]+|[^\s]/gu;
const NUMBER = /[$€£₹]\s?\d[\d,]*(?:\.\d+)?|\d+(?:\.\d+)?\s?%|\b\d+(?:\.\d+)?\)?\s?(?:days?|months?|years?)\b/gi;

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
const words = (s: string) => s.match(WORD) ?? [];
const bag = (s: string) => new Set(words(norm(s)).filter((w) => w.length > 1));

function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size && !b.size) return 1;
  let inter = 0;
  for (const w of a) if (b.has(w)) inter++;
  return inter / (a.size + b.size - inter);
}

/** Word-level diff with a plain LCS table. Clauses are short, so this stays cheap. */
export function diffWords(before: string, after: string): Token[] {
  const a = words(before);
  const b = words(after);
  const n = a.length;
  const m = b.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i][j] = a[i].toLowerCase() === b[j].toLowerCase() ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: Token[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i].toLowerCase() === b[j].toLowerCase()) {
      out.push({ text: b[j], op: "same" });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) out.push({ text: a[i++], op: "del" });
    else out.push({ text: b[j++], op: "add" });
  }
  while (i < n) out.push({ text: a[i++], op: "del" });
  while (j < m) out.push({ text: b[j++], op: "add" });
  return out;
}

const numValue = (s: string) => Number(s.replace(/[^\d.]/g, ""));

function numberChanges(before: string, after: string) {
  const a = before.match(NUMBER) ?? [];
  const b = after.match(NUMBER) ?? [];
  const out: { before: string; after: string }[] = [];
  for (let k = 0; k < Math.min(a.length, b.length); k++) {
    const clean = (x: string) => x.replace(")", "").replace(/\s+/g, " ").trim();
    if (norm(a[k]) !== norm(b[k])) out.push({ before: clean(a[k]), after: clean(b[k]) });
  }
  return out;
}

/**
 * Higher money, rates and fees are worse. Longer terms and notice periods
 * lock the reader in, so they are worse; shorter grace, refund or response
 * windows are worse.
 */
function judge(text: string, nums: { before: string; after: string }[]): boolean | null {
  if (!nums.length) return null;
  const t = text.toLowerCase();
  const windowLike = /\b(within|grace|refund|return|to respond|to dispute|to cancel)\b/.test(t);
  let worse = 0;
  for (const n of nums) {
    const d = numValue(n.after) - numValue(n.before);
    if (!d) continue;
    const isTime = /day|month|year/i.test(n.after);
    if (isTime && windowLike) worse += d < 0 ? 1 : -1;
    else if (isTime) worse += d > 0 ? 1 : -1; // longer lock-in or term
    else worse += d > 0 ? 1 : -1;
  }
  return worse === 0 ? null : worse > 0;
}

export function compareDocuments(
  beforeText: string,
  afterText: string,
  beforeAnalysis: Analysis,
  afterAnalysis: Analysis,
): Comparison {
  const A = segments(beforeText).filter((s) => /[\p{L}\p{N}]/u.test(s.text));
  const B = segments(afterText).filter((s) => /[\p{L}\p{N}]/u.test(s.text));
  const aBags = A.map((s) => bag(s.text));
  const aNorm = A.map((s) => norm(s.text));
  const usedA = new Set<number>();

  const changed: ChangedClause[] = [];
  const added: Segment[] = [];
  let unchanged = 0;

  // Exact matches first, so a moved clause does not get paired with a near-twin.
  const exact = new Map<number, number>();
  B.forEach((s, j) => {
    const i = aNorm.findIndex((t, k) => !usedA.has(k) && t === norm(s.text));
    if (i >= 0) {
      usedA.add(i);
      exact.set(j, i);
    }
  });

  B.forEach((s, j) => {
    if (exact.has(j)) {
      unchanged++;
      return;
    }
    const sb = bag(s.text);
    let best = -1;
    let bestScore = 0;
    aBags.forEach((ab, i) => {
      if (usedA.has(i)) return;
      const score = jaccard(ab, sb);
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    });
    if (best >= 0 && bestScore >= 0.45) {
      usedA.add(best);
      const numbers = numberChanges(A[best].text, s.text);
      changed.push({
        before: A[best],
        after: s,
        tokens: diffWords(A[best].text, s.text),
        numbers,
        worse: judge(s.text, numbers),
      });
    } else added.push(s);
  });

  const removed = A.filter((_, i) => !usedA.has(i));

  const ruleSet = (a: Analysis) => new Map(a.risks.map((r) => [r.rule, r]));
  const rb = ruleSet(beforeAnalysis);
  const ra = ruleSet(afterAnalysis);
  const risksAdded = [...ra.values()].filter((r) => !rb.has(r.rule));
  const risksRemoved = [...rb.values()].filter((r) => !ra.has(r.rule));

  const dateMap = new Map<string, { label: string; before?: string; after?: string }>();
  for (const d of beforeAnalysis.deadlines) if (!dateMap.has(d.label)) dateMap.set(d.label, { label: d.label, before: d.date });
  for (const d of afterAnalysis.deadlines) {
    const e = dateMap.get(d.label) ?? { label: d.label };
    if (!e.after) e.after = d.date;
    dateMap.set(d.label, e);
  }
  const dates = [...dateMap.values()].filter((d) => d.before !== d.after);

  const total = Math.max(A.length, B.length) || 1;
  return {
    changed,
    added,
    removed,
    risksAdded,
    risksRemoved,
    dates,
    unchanged,
    similarity: Math.round((unchanged / total) * 100),
  };
}

/** One-line summary for the top of the comparison. */
export function compareHeadline(c: Comparison): string {
  const parts: string[] = [];
  const worse = c.changed.filter((x) => x.worse === true).length;
  const better = c.changed.filter((x) => x.worse === false).length;
  if (c.changed.length) parts.push(`${c.changed.length} clause${c.changed.length === 1 ? "" : "s"} changed`);
  if (c.added.length) parts.push(`${c.added.length} new`);
  if (c.removed.length) parts.push(`${c.removed.length} removed`);
  if (!parts.length) return "No differences in wording found.";
  let tail = "";
  if (worse && !better) tail = ` The number changes all look worse for you.`;
  else if (worse) tail = ` ${worse} number change${worse === 1 ? " looks" : "s look"} worse for you and ${better} better.`;
  else if (better) tail = ` The number changes look better for you.`;
  if (c.risksAdded.length) tail += ` ${c.risksAdded.length} new risky term${c.risksAdded.length === 1 ? "" : "s"}.`;
  return parts.join(", ") + "." + tail;
}
