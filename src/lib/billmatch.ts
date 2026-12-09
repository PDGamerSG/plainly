/**
 * Match a provider's bill against the insurer's Explanation of Benefits.
 * In-network providers agree to accept the insurer's allowed amount, so the
 * patient should owe what the EOB says, not the provider's full charge.
 */

import type { Analysis, MoneyItem } from "@/lib/analysis";

export interface MatchLine {
  label: string;
  billed?: number;
  youOwe?: number;
}

export interface BillMatch {
  billDue?: number;
  eobOwe?: number;
  currency: string;
  difference?: number;
  verdict: "overbilled" | "matches" | "underbilled" | "unknown";
  lines: MatchLine[];
  /** The bill shows no insurance payment although the EOB says the plan paid. */
  missingInsurancePayment: boolean;
  inNetwork: boolean;
}

const words = (s: string) =>
  new Set(
    s
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2),
  );
const similar = (a: string, b: string) => {
  const A = words(a);
  const B = words(b);
  let n = 0;
  for (const w of A) if (B.has(w)) n++;
  return A.size && B.size ? n / Math.min(A.size, B.size) : 0;
};

const cleanLabel = (l: string) => l.replace(/^…/, "").replace(/\s{2,}.*$/, "").trim();
const isTotal = (m: MoneyItem) => /\b(total|amount due|balance|you may owe|insurance|payment|adjust)/i.test(m.label);

function dueAmount(a: Analysis): number | undefined {
  const due = a.money.filter((m) => m.kind === "due" && m.currency !== "%");
  if (due.length) return Math.max(...due.map((m) => m.amount));
  return undefined;
}

function eobOwe(eob: Analysis, eobText: string): number | undefined {
  const total = eob.money.find((m) => /^total\b/i.test(m.label.trim()) && m.currency !== "%");
  if (total) return total.amount;
  const m = /you may owe[^$\d]{0,40}\$?\s?([\d,]+\.\d{2})/i.exec(eobText);
  return m ? Number(m[1].replace(/,/g, "")) : dueAmount(eob);
}

export function matchBillToEob(bill: Analysis, billText: string, eob: Analysis, eobText: string): BillMatch {
  const currency = bill.money.find((m) => m.currency !== "%")?.currency ?? "USD";
  const billDue = dueAmount(bill);
  const owe = eobOwe(eob, eobText);

  const billItems = bill.money.filter((m) => m.currency !== "%" && !isTotal(m) && m.amount > 0);
  const eobItems = eob.money.filter((m) => m.currency !== "%" && !isTotal(m) && !/^total\b/i.test(m.label.trim()));
  const used = new Set<number>();
  const lines: MatchLine[] = billItems.map((b) => {
    let best = -1;
    let score = 0;
    eobItems.forEach((e, i) => {
      if (used.has(i)) return;
      const s = similar(cleanLabel(b.label), cleanLabel(e.label));
      if (s > score) {
        score = s;
        best = i;
      }
    });
    if (best >= 0 && score >= 0.5) {
      used.add(best);
      return { label: cleanLabel(b.label), billed: b.amount, youOwe: eobItems[best].amount };
    }
    return { label: cleanLabel(b.label), billed: b.amount };
  });

  let verdict: BillMatch["verdict"] = "unknown";
  let difference: number | undefined;
  if (billDue !== undefined && owe !== undefined) {
    difference = Math.round((billDue - owe) * 100) / 100;
    verdict = Math.abs(difference) < 1 ? "matches" : difference > 0 ? "overbilled" : "underbilled";
  }

  return {
    billDue,
    eobOwe: owe,
    currency,
    difference,
    verdict,
    lines,
    missingInsurancePayment: /insurance (?:payments?|paid)[^$\d]{0,30}\$?\s?0\.00/i.test(billText) && /plan paid|insurance paid/i.test(eobText),
    inNetwork: /\bin-?network\b/i.test(eobText) && !/\bout-?of-?network\b/i.test(eobText),
  };
}
