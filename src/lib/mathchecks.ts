import type { Analysis, MoneyItem } from "@/lib/analysis/types";
import { amountDue, nextDeadline } from "@/lib/analysis/headline";
import { localDates } from "@/lib/hindi";
import { daysBetween, formatDate, formatMoney, todayIso } from "@/lib/analysis/extract";

export interface MathCheck {
  id: string;
  title: string;
  /** What we calculated, in words. */
  working: string;
  result: string;
  status: "ok" | "warn" | "info";
  /** Natural-language query that Wolfram|Alpha can verify. */
  wolframQuery: string;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

const sumOf = (items: MoneyItem[]) => round2(items.reduce((s, m) => s + m.amount, 0));

/** Totals and account facts, which are not lines to add up. */
const NOT_A_LINE = /\b(?:(?:sub)?total|gross|net|minimum|limit|available|estimated|previous|last (?:bill|month|statement)|if paid|after (?:the )?due|year to date|deductible|out-of-pocket|responsibility|balance|due|owe)\b/i;

/**
 * The lines that should add up to the amount due. Credits are subtracted
 * whether the bill prints them as "-$100" or as "Insurance paid $100".
 */
function billLines(a: Analysis, due: MoneyItem, cur: string): { lineItems: MoneyItem[]; complete: boolean } {
  const rows = a.money.filter((m) => m !== due && m.currency === cur && m.amount !== 0 && !NOT_A_LINE.test(m.label));
  const signed = rows.map((m) => (m.kind === "credit" ? { ...m, amount: -Math.abs(m.amount) } : m));
  const core = signed.filter((m) => m.kind === "charge" || m.kind === "credit");
  // Taxes and fees are sometimes part of the total and sometimes only a warning ("a late fee of $35 applies").
  const candidates = [core, signed.filter((m) => m.kind !== "limit"), signed.filter((m) => m.kind !== "limit" && m.kind !== "fee"), signed.filter((m) => m.kind !== "limit" && m.kind !== "other")];
  const exact = candidates.find((c) => sumOf(c) === due.amount);
  return { lineItems: exact ?? core, complete: !signed.some((m) => m.kind === "other" || m.kind === "fee") };
}

const T = {
  en: {
    items: "Do the line items add up?",
    adds: (due: string) => `Yes. The items add up to the amount due, ${due}.`,
    off: (sum: string, due: string, diff: string) => `The items add up to ${sum}, but the amount due is ${due} (a difference of ${diff}). Ask them to explain.`,
    without: "What you'd owe without the duplicate",
    drops: (to: string, saving: string) => `If the repeated charge is an error, the amount due drops to ${to}, saving ${saving}.`,
    interest: (r: number) => `Cost of ${r}% interest over a year`,
    costs: (on: string, isDue: boolean, r: number, cost: string) => `On ${isDue ? "the amount due" : "a balance"} of ${on}, ${r}% a year compounded monthly costs about ${cost} in interest over 12 months if nothing is paid.`,
    increase: (p: number) => `Payment after a ${p}% increase`,
    becomes: (from: string, to: string, yearly: string) => `${from} becomes ${to} a month, or ${yearly} more per year.`,
    left: "Time left before the next deadline",
    days: (n: number, date: string, label: string) => `${n} day${n === 1 ? "" : "s"} until ${date} (${label}).`,
  },
  hi: {
    items: "क्या सारी मदें जुड़कर सही बैठती हैं?",
    adds: (due: string) => `हाँ। सारी मदें जुड़कर देय रकम ${due} के बराबर हैं।`,
    off: (sum: string, due: string, diff: string) => `मदें जुड़कर ${sum} होती हैं, लेकिन देय रकम ${due} है (${diff} का फ़र्क)। उनसे कारण पूछें।`,
    without: "दोहरा शुल्क हटे तो कितना देना होगा",
    drops: (to: string, saving: string) => `अगर दोबारा लगा शुल्क गलती है, तो देय रकम ${to} रह जाती है, यानी ${saving} की बचत।`,
    interest: (r: number) => `एक साल में ${r}% ब्याज का खर्च`,
    costs: (on: string, isDue: boolean, r: number, cost: string) => `${isDue ? "देय रकम" : "बकाया"} ${on} पर ${r}% सालाना ब्याज, हर महीने जुड़कर, 12 महीने में लगभग ${cost} होता है अगर कुछ न चुकाया जाए।`,
    increase: (p: number) => `${p}% बढ़ने के बाद भुगतान`,
    becomes: (from: string, to: string, yearly: string) => `${from} बढ़कर हर महीने ${to} हो जाता है, यानी साल में ${yearly} ज़्यादा।`,
    left: "अगली आख़िरी तारीख में बचा समय",
    days: (n: number, date: string) => `${date} में ${n} दिन बाकी हैं।`,
  },
};

export function buildMathChecks(a: Analysis, today = todayIso(), lang: "en" | "hi" = "en"): MathCheck[] {
  const L = T[lang];
  const day = (iso: string) => localDates(formatDate(iso), lang);
  const checks: MathCheck[] = [];
  const cur = a.money.find((m) => m.currency !== "%")?.currency ?? "USD";
  const fmt = (n: number) => formatMoney(n, cur);
  const due = amountDue(a);
  const { lineItems, complete } = due ? billLines(a, due, cur) : { lineItems: [], complete: false };

  // Only say the sum is wrong when every line was understood. Otherwise the gap may be ours, not theirs.
  if (due && lineItems.filter((m) => m.amount > 0).length >= 2 && (complete || sumOf(lineItems) === due.amount)) {
    const sum = sumOf(lineItems);
    const diff = round2(sum - due.amount);
    checks.push({
      id: "line-items",
      title: L.items,
      working: `${lineItems.map((m) => fmt(m.amount)).join(" + ").replace(/\+ -/g, "− ")} = ${fmt(sum)}`,
      result:
        Math.abs(diff) < 0.01
          ? L.adds(fmt(due.amount))
          : L.off(fmt(sum), fmt(due.amount), fmt(Math.abs(diff))),
      status: Math.abs(diff) < 0.01 ? "ok" : "warn",
      wolframQuery: `${lineItems.map((m) => m.amount).join(" + ")}`,
    });
  }

  const dup = a.risks.find((r) => r.rule === "duplicate_charge");
  if (dup && due) {
    const m = a.money.find((x) => x.evidence.start === dup.evidence.start && x.kind !== "rate");
    if (m) {
      const fixed = round2(due.amount - m.amount);
      checks.push({
        id: "without-duplicate",
        title: L.without,
        working: `${fmt(due.amount)} − ${fmt(m.amount)} = ${fmt(fixed)}`,
        result: L.drops(fmt(fixed), fmt(m.amount)),
        status: "warn",
        wolframQuery: `${due.amount} - ${m.amount}`,
      });
    }
  }

  const rates = a.money.filter((m) => m.currency === "%" && m.amount > 0 && m.amount < 60);
  const apr = rates.find((r) => /apr|interest|per annum|p\.a\./i.test(r.label + " " + r.evidence.quote) && !/increase|escalat/i.test(r.evidence.quote));
  const balance = due?.amount ?? 1000;
  if (apr) {
    const r = apr.amount;
    const yearly = round2(balance * (Math.pow(1 + r / 1200, 12) - 1));
    checks.push({
      id: "interest",
      title: L.interest(r),
      working: `${fmt(balance)} × ((1 + ${r}% ÷ 12)^12 − 1)`,
      result: L.costs(fmt(balance), Boolean(due), r, fmt(yearly)),
      status: "info",
      wolframQuery: `${balance} * ((1 + ${r}/1200)^12 - 1)`,
    });
  }

  const inc = rates.find((x) => /increase|escalat/i.test(x.evidence.quote));
  const rent = a.money.find((m) => /\brent\b/i.test(m.label) && m.currency !== "%" && m.amount > 0);
  if (inc && rent) {
    const next = round2(rent.amount * (1 + inc.amount / 100));
    checks.push({
      id: "increase",
      title: L.increase(inc.amount),
      working: `${fmt(rent.amount)} × ${1 + inc.amount / 100}`,
      result: L.becomes(fmt(rent.amount), fmt(next), fmt(round2((next - rent.amount) * 12))),
      status: "info",
      wolframQuery: `${rent.amount} * (1 + ${inc.amount}/100)`,
    });
  }

  const next = nextDeadline(a, today);
  if (next) {
    const days = daysBetween(today, next.date);
    checks.push({
      id: "days-left",
      title: L.left,
      working: `${day(today)} → ${day(next.date)}`,
      result: L.days(days, day(next.date), next.label.replace(/ \(.*\)$/, "").toLowerCase()),
      status: days <= 14 ? "warn" : "info",
      wolframQuery: `days from ${today} to ${next.date}`,
    });
  }
  return checks;
}
