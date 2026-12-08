import type { Analysis } from "@/lib/analysis/types";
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

export function buildMathChecks(a: Analysis, today = todayIso()): MathCheck[] {
  const checks: MathCheck[] = [];
  const cur = a.money.find((m) => m.currency !== "%")?.currency ?? "USD";
  const fmt = (n: number) => formatMoney(n, cur);
  const due = a.money.filter((m) => m.kind === "due" && m.currency !== "%").sort((x, y) => y.amount - x.amount)[0];
  const lineItems = a.money.filter((m) => (m.kind === "charge" || m.kind === "credit") && m.currency === cur);

  if (due && lineItems.filter((m) => m.kind === "charge").length >= 2) {
    const sum = round2(lineItems.reduce((s, m) => s + m.amount, 0));
    const diff = round2(sum - due.amount);
    checks.push({
      id: "line-items",
      title: "Do the line items add up?",
      working: `${lineItems.map((m) => fmt(m.amount)).join(" + ").replace(/\+ -/g, "− ")} = ${fmt(sum)}`,
      result:
        Math.abs(diff) < 0.01
          ? `Yes. The items add up to the amount due, ${fmt(due.amount)}.`
          : `The items add up to ${fmt(sum)}, but the amount due is ${fmt(due.amount)} (a difference of ${fmt(Math.abs(diff))}). Ask them to explain.`,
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
        title: "What you'd owe without the duplicate",
        working: `${fmt(due.amount)} − ${fmt(m.amount)} = ${fmt(fixed)}`,
        result: `If the repeated charge is an error, the amount due drops to ${fmt(fixed)}, saving ${fmt(m.amount)}.`,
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
      title: `Cost of ${r}% interest over a year`,
      working: `${fmt(balance)} × ((1 + ${r}% ÷ 12)^12 − 1)`,
      result: `On ${due ? "the amount due" : "a balance"} of ${fmt(balance)}, ${r}% a year compounded monthly costs about ${fmt(yearly)} in interest over 12 months if nothing is paid.`,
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
      title: `Payment after a ${inc.amount}% increase`,
      working: `${fmt(rent.amount)} × ${1 + inc.amount / 100}`,
      result: `${fmt(rent.amount)} becomes ${fmt(next)} a month, or ${fmt(round2((next - rent.amount) * 12))} more per year.`,
      status: "info",
      wolframQuery: `${rent.amount} * (1 + ${inc.amount}/100)`,
    });
  }

  const upcoming = a.deadlines.filter((d) => d.date >= today);
  const next = upcoming.find((d) => d.severity === "high") ?? upcoming[0];
  if (next) {
    const days = daysBetween(today, next.date);
    checks.push({
      id: "days-left",
      title: "Time left before the next deadline",
      working: `${formatDate(today)} → ${formatDate(next.date)}`,
      result: `${days} day${days === 1 ? "" : "s"} until ${formatDate(next.date)} (${next.label.replace(/ \(.*\)$/, "").toLowerCase()}).`,
      status: days <= 14 ? "warn" : "info",
      wolframQuery: `days from ${today} to ${next.date}`,
    });
  }
  return checks;
}
