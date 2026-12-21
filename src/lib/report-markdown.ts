import { formatMoney, type Analysis } from "@/lib/analysis";
import { formatDate } from "@/lib/analysis/extract";

const SEV = { high: "Important", medium: "Worth checking", low: "Good to know" } as const;
const KIND: Record<Analysis["money"][number]["kind"], string> = {
  due: "Amount due",
  charge: "Charge",
  credit: "Credit",
  fee: "Fee",
  rate: "Rate",
  limit: "Limit",
  other: "Other",
};

const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
const amount = (m: Analysis["money"][number]) => (m.currency === "%" ? `${m.amount}%` : formatMoney(m.amount, m.currency));

/**
 * The whole report as a Markdown file someone can keep, print or forward:
 * the bottom line, money, dates, flags with the sentence each came from,
 * the to-do list and questions to ask. Text is already redacted.
 */
export function reportToMarkdown(a: Analysis, opts: { fileName?: string; generatedOn?: string } = {}): string {
  const out: string[] = [];
  out.push(`# ${a.title}`, "");
  const meta = [a.facts.find((f) => f.label === "Type")?.value, opts.fileName, opts.generatedOn && `Explained on ${opts.generatedOn}`].filter(Boolean);
  if (meta.length) out.push(`_${meta.join(" · ")}_`, "");
  out.push(`> **Bottom line:** ${a.bottomLine}`, "", a.summary, "");

  const facts = a.facts.filter((f) => f.label !== "Type");
  if (facts.length) {
    out.push("## Key facts", "");
    for (const f of facts) out.push(`- **${f.label}:** ${f.value}`);
    out.push("");
  }

  if (a.actions.length) {
    out.push("## What to do", "");
    for (const x of a.actions) out.push(`- [ ] ${x.text}${x.dueDate ? ` (by ${formatDate(x.dueDate)})` : ""}`);
    out.push("");
  }

  if (a.deadlines.length) {
    out.push("## Dates", "", "| Date | What | Importance |", "| --- | --- | --- |");
    for (const d of a.deadlines) out.push(`| ${formatDate(d.date)} | ${cell(d.label)} | ${SEV[d.severity]} |`);
    out.push("");
  }

  if (a.money.length) {
    out.push("## Money", "", "| What | Kind | Amount |", "| --- | --- | ---: |");
    for (const m of a.money) out.push(`| ${cell(m.label)} | ${KIND[m.kind]} | ${amount(m)} |`);
    out.push("");
  }

  if (a.risks.length) {
    out.push("## Flags", "");
    for (const r of a.risks) {
      out.push(`### ${SEV[r.severity]}: ${r.title}`, "", r.explanation, "");
      if (r.evidence.quote) out.push(`> “${r.evidence.quote.trim()}”`, "");
      if (r.suggestion) out.push(`**What you can do:** ${r.suggestion}`, "");
    }
  }

  const verdict = { likely_safe: "No scam signs found", be_careful: "Be careful", likely_scam: "Likely scam" }[a.scam.verdict];
  out.push("## Scam check", "", `**${verdict}** (${a.scam.score}/100)`, "");
  for (const s of a.scam.signals) out.push(`- ${s.title}`);
  if (a.scam.signals.length) out.push("");

  if (a.questions.length) {
    out.push("## Questions to ask", "");
    a.questions.forEach((q, i) => out.push(`${i + 1}. ${q}`));
    out.push("");
  }

  out.push("---", "", "Made with Plainly (plainly.pallabdas.me). Personal details were masked on the device before analysis. General information, not legal or financial advice.", "");
  return out.join("\n");
}
