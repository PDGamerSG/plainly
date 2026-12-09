import "server-only";
import { z } from "zod";
import type { Analysis, Risk } from "@/lib/analysis/types";
import { DOC_TYPES } from "@/lib/analysis/types";
import { LANGUAGES } from "@/lib/analysis/request";
import type { LlmProvider } from "./provider";
import { allowedNumbers, unsupportedNumbers } from "./numbers";
import { formatDate } from "@/lib/analysis/extract";

const Sev = z.enum(["high", "medium", "low"]);

export const AiAnalysisSchema = z.object({
  docType: z.enum(DOC_TYPES),
  title: z.string(),
  summary: z.string(),
  bottomLine: z.string(),
  actions: z.array(z.object({ text: z.string(), priority: Sev, dueDate: z.string().nullable() })),
  questions: z.array(z.string()),
  additionalRisks: z.array(
    z.object({
      title: z.string(),
      explanation: z.string(),
      suggestion: z.string(),
      severity: Sev,
      quote: z.string(),
    }),
  ),
  /** Rewrites of the rules engine's risk text in the reader's language and level. */
  riskRewrites: z.array(
    z.object({ id: z.string(), title: z.string(), explanation: z.string(), suggestion: z.string() }),
  ),
  deadlineLabels: z.array(z.object({ id: z.string(), label: z.string() })),
});
type AiAnalysis = z.infer<typeof AiAnalysisSchema>;

const LEVEL_GUIDE = {
  simple:
    "Write for someone reading at about a 6th-grade level, or reading in a second language. Short sentences. No jargon. Explain any unavoidable term in brackets.",
  standard: "Write clearly for a general adult reader. Plain words, short paragraphs.",
  expert:
    "Write for a reader who wants detail. Keep correct technical and legal terms, and mention the specific clause or section where useful.",
};

const SYSTEM = `You are Plainly, an assistant that explains documents to ordinary people so they understand what they are being asked to pay, sign, or do.

You receive a document whose personal details were masked (tokens like [NAME], [ID ••42], [PHONE]). You also receive findings from a deterministic rules engine. The rules findings are reliable: never contradict their dates or amounts, and never drop them.

Your job:
1. Write a plain-language summary (3-5 sentences) and a one-sentence bottom line that tells the reader what to do first. The bottom line must give the same advice as the rules engine's "bottomLine" (you may make it clearer, never weaker). Copy every date and amount exactly from the findings; do not compute or convert them.
2. Write a short ordered list of concrete actions. Put a date (YYYY-MM-DD) on an action only when the document gives it.
3. Suggest up to 5 questions the reader could ask the sender.
4. Add risks the rules missed, if any, but ONLY when you can quote the exact supporting text from the document, copied character for character. If you cannot quote it exactly, leave it out.
5. Rewrite the rules engine's risk titles, explanations and suggestions in the reader's language and reading level, keeping each id.
6. Rewrite deadline labels in the reader's language, keeping each id.

Rules: Be accurate and calm. Do not give legal, medical or tax advice beyond explaining what the document says and sensible next steps. Never invent amounts, dates, names, phone numbers or websites. If the document looks like a scam, say so plainly and tell the reader not to click, call, reply or pay.`;

export interface EnhanceOptions {
  language: string;
  readingLevel: Analysis["readingLevel"];
  /** Translates rules text when the model's version fails the number check (e.g. Sarvam translate). */
  translate?: (text: string) => Promise<string>;
}

export async function enhanceWithAi(provider: LlmProvider, text: string, rules: Analysis, opts: EnhanceOptions): Promise<Analysis> {
  const langLabel = LANGUAGES.find((l) => l.code === opts.language)?.label ?? "English";
  const findings = {
    bottomLine: rules.bottomLine,
    summary: rules.summary,
    docType: rules.docType,
    facts: rules.facts,
    deadlines: rules.deadlines.map((d) => ({ id: d.id, date: d.date, readable: formatDate(d.date), label: d.label, quote: d.evidence.quote })),
    money: rules.money.slice(0, 25).map((m) => ({ label: m.label, amount: m.amount, currency: m.currency, kind: m.kind })),
    risks: rules.risks.map((r) => ({ id: r.id, title: r.title, severity: r.severity, quote: r.evidence.quote })),
    scam: { score: rules.scam.score, verdict: rules.scam.verdict, signals: rules.scam.signals.map((s) => s.title) },
  };

  const user = `Reader's language: ${langLabel} (${opts.language}). Write every field in this language.
Reading level: ${LEVEL_GUIDE[opts.readingLevel]}

Rules engine findings (JSON):
${JSON.stringify(findings)}

Return JSON with this shape:
{"docType": one of ${DOC_TYPES.join("|")}, "title": string, "summary": string, "bottomLine": string,
 "actions": [{"text": string, "priority": "high"|"medium"|"low", "dueDate": "YYYY-MM-DD"|null}],
 "questions": [string], "additionalRisks": [{"title","explanation","suggestion","severity","quote"}],
 "riskRewrites": [{"id","title","explanation","suggestion"}], "deadlineLabels": [{"id","label"}]}

<document>
${text}
</document>`;

  const ai = await provider.json({ system: SYSTEM, user, schema: AiAnalysisSchema });
  return guardNumbers(merge(text, rules, ai, provider, opts), rules, text, opts);
}

/**
 * Replace any AI-written field that mentions a number found in neither the
 * document nor the rules findings. Wrong dates and amounts are the most
 * harmful mistake a model can make here, so the rules text wins.
 */
async function guardNumbers(out: Analysis, rules: Analysis, text: string, opts: EnhanceOptions): Promise<Analysis> {
  const allowed = allowedNumbers([
    text,
    JSON.stringify(rules.facts),
    ...rules.deadlines.flatMap((d) => [d.date, formatDate(d.date), d.label]),
    ...rules.money.map((m) => `${m.amount}`),
    `${rules.scam.score} 100`,
  ]);
  const bad = (s: string) => unsupportedNumbers(s, allowed).length > 0;
  const fallback = async (s: string) => {
    if (opts.language === "en" || !opts.translate) return s;
    try {
      return await opts.translate(s);
    } catch {
      return s;
    }
  };
  const result = { ...out };
  const replaced: string[] = [];
  if (bad(out.summary)) {
    result.summary = await fallback(rules.summary);
    replaced.push("summary");
  }
  if (bad(out.bottomLine)) {
    result.bottomLine = await fallback(rules.bottomLine);
    replaced.push("bottomLine");
  }
  if (out.actions.some((a) => bad(a.text))) {
    result.actions = await Promise.all(rules.actions.map(async (a) => ({ ...a, text: await fallback(a.text) })));
    replaced.push("actions");
  }
  result.questions = out.questions.filter((q) => !bad(q));
  result.risks = out.risks.map((r) => (r.rule !== "ai" && (bad(r.explanation) || bad(r.suggestion ?? "")) ? rules.risks.find((x) => x.id === r.id) ?? r : r));
  if (replaced.length) console.warn(`AI text replaced after number check: ${replaced.join(", ")}`);
  return result;
}

function merge(
  text: string,
  rules: Analysis,
  ai: AiAnalysis,
  provider: LlmProvider,
  opts: { language: string; readingLevel: Analysis["readingLevel"] },
): Analysis {
  const rewrites = new Map(ai.riskRewrites.map((r) => [r.id, r]));
  const risks: Risk[] = rules.risks.map((r) => {
    const w = rewrites.get(r.id);
    return w ? { ...r, title: w.title || r.title, explanation: w.explanation || r.explanation, suggestion: w.suggestion || r.suggestion } : r;
  });

  // Model-proposed risks are kept only if their quote is really in the document.
  for (const [i, r] of ai.additionalRisks.entries()) {
    const quote = r.quote.trim();
    if (quote.length < 8) continue;
    const start = text.indexOf(quote);
    if (start < 0) continue;
    if (risks.some((x) => x.evidence.start !== undefined && start >= x.evidence.start && start < (x.evidence.end ?? 0))) continue;
    risks.push({
      id: `ai-${i}`,
      rule: "ai",
      title: r.title,
      explanation: r.explanation,
      suggestion: r.suggestion,
      severity: r.severity,
      evidence: { quote, start, end: start + quote.length },
    });
  }
  const rank = { high: 0, medium: 1, low: 2 } as const;
  risks.sort((a, b) => rank[a.severity] - rank[b.severity]);

  const labels = new Map(ai.deadlineLabels.map((d) => [d.id, d.label]));
  const isoDate = /^\d{4}-\d{2}-\d{2}$/;

  // A scam verdict from the rules stays the headline even if the model is less alarmed.
  const keepRulesHeadline = rules.scam.verdict === "likely_scam" && opts.language === "en";

  return {
    ...rules,
    docType: rules.docType === "other" ? ai.docType : rules.docType,
    title: ai.title || rules.title,
    summary: keepRulesHeadline ? rules.summary : ai.summary || rules.summary,
    bottomLine: keepRulesHeadline ? rules.bottomLine : ai.bottomLine || rules.bottomLine,
    actions: ai.actions.length
      ? ai.actions.map((a, i) => ({
          id: `a-${i}`,
          text: a.text,
          priority: a.priority,
          dueDate: a.dueDate && isoDate.test(a.dueDate) ? a.dueDate : undefined,
        }))
      : rules.actions,
    questions: ai.questions.length ? ai.questions.slice(0, 6) : rules.questions,
    risks,
    deadlines: rules.deadlines.map((d) => ({ ...d, label: labels.get(d.id) || d.label })),
    sources: ["rules", "ai"],
    model: provider.model,
    language: opts.language,
    readingLevel: opts.readingLevel,
  };
}
