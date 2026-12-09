import type { Analysis } from "@/lib/analysis";
import { formatMoney } from "@/lib/analysis";
import { formatDate } from "@/lib/analysis/extract";

/**
 * A plain-text summary of a report, for sharing with family, a caseworker
 * or a lawyer. Built only from the analysis, which already uses masked
 * text, so no personal details are included.
 */
export function reportToText(a: Analysis, opts: { markdown?: boolean } = {}): string {
  const md = opts.markdown;
  const h = (s: string) => (md ? `## ${s}` : s.toUpperCase());
  const li = (s: string) => `- ${s}`;
  const out: string[] = [];
  out.push(md ? `# ${a.title}` : a.title, "");
  out.push(md ? `**Bottom line:** ${a.bottomLine}` : `Bottom line: ${a.bottomLine}`, "");
  out.push(a.summary, "");

  if (a.actions.length) {
    out.push(h("What to do"));
    a.actions.forEach((x, i) => out.push(`${i + 1}. ${x.text}${x.dueDate ? ` (by ${formatDate(x.dueDate)})` : ""}`));
    out.push("");
  }
  if (a.deadlines.length) {
    out.push(h("Dates"));
    for (const d of a.deadlines) out.push(li(`${formatDate(d.date)}: ${d.label}`));
    out.push("");
  }
  const money = a.money.filter((m) => m.kind === "due" || m.kind === "fee");
  if (money.length) {
    out.push(h("Money"));
    for (const m of money.slice(0, 8))
      out.push(li(`${m.label}: ${m.currency === "%" ? `${m.amount}%` : formatMoney(m.amount, m.currency)}`));
    out.push("");
  }
  if (a.risks.length) {
    out.push(h("Watch out for"));
    for (const r of a.risks) out.push(li(`${r.title}. ${r.explanation}`));
    out.push("");
  }
  if (a.scam.verdict !== "likely_safe") {
    out.push(h("Scam check"));
    out.push(`Scam risk ${a.scam.score}/100: ${a.scam.signals.map((s) => s.title.toLowerCase()).join(", ")}.`, "");
  }
  if (a.questions.length) {
    out.push(h("Questions to ask"));
    for (const q of a.questions) out.push(li(q));
    out.push("");
  }
  out.push("Explained by Plainly. Not legal, medical or financial advice.");
  return out.join("\n");
}
