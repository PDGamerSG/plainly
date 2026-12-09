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

/**
 * A short "can you check this before I pay?" message for a family member,
 * friend or caseworker. Scams work by rushing people and keeping them from
 * asking anyone; a second opinion breaks both. Built from masked data only.
 */
export function trustedCheckMessage(a: Analysis): string {
  const lines: string[] = [];
  const due = a.facts.find((f) => f.label === "Amount due")?.value;
  const from = a.facts.find((f) => f.label === "From")?.value;
  lines.push(`Can you look at this with me before I do anything? It's ${from ? `from ${from}` : "a document I received"}.`);
  if (due) lines.push(`It says I owe ${due}.`);
  const next = a.deadlines.find((d) => d.severity === "high") ?? a.deadlines[0];
  if (next) lines.push(`Deadline: ${formatDate(next.date)} (${next.label.replace(/ \(.*\)$/, "").toLowerCase()}).`);
  if (a.scam.verdict === "likely_scam") lines.push(`Plainly thinks it is probably a scam (${a.scam.score}/100).`);
  else if (a.scam.verdict === "be_careful") lines.push(`Plainly says to be careful: it has some scam warning signs.`);
  const flags = a.risks.filter((r) => r.severity === "high").slice(0, 3);
  if (flags.length) lines.push(`Things to check: ${flags.map((r) => r.title.toLowerCase()).join("; ")}.`);
  lines.push(`Plainly's advice: ${a.bottomLine}`);
  return lines.join("\n");
}

export function shareLinks(message: string, subject: string) {
  const enc = encodeURIComponent;
  return {
    whatsapp: `https://wa.me/?text=${enc(message)}`,
    sms: `sms:?&body=${enc(message)}`,
    email: `mailto:?subject=${enc(subject)}&body=${enc(message)}`,
  };
}
