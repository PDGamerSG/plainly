import "server-only";
import { z } from "zod";
import type { Analysis, Risk } from "@/lib/analysis/types";
import { DOC_TYPES } from "@/lib/analysis/types";
import { LANGUAGES } from "@/lib/analysis/request";
import type { LlmProvider } from "./provider";
import { allowedNumbers, unsupportedNumbers } from "./numbers";
import { findDates, formatDate } from "@/lib/analysis/extract";
import { SCAM_THRESHOLDS } from "@/lib/analysis/scam";
import { SCAM_BOTTOM_LINE } from "@/lib/analysis/engine";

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
  /** A scam the rules did not recognise. Null when the message looks genuine. */
  scamConcern: z.object({ reason: z.string(), quote: z.string() }).nullable(),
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
7. Judge for yourself whether this is a scam. The rules engine knows common patterns and misses new ones. If you believe the message is an attempt to defraud the reader, set "scamConcern" with a short reason (under 12 words) and the exact phrase that gives it away, copied character for character. A genuine bill, notice, reminder or code is not a scam because it is urgent, mentions money or has a link. If you are not fairly sure, use null.

Rules: Be accurate and calm. Do not give legal, medical or tax advice beyond explaining what the document says and sensible next steps. Never invent amounts, dates, names, phone numbers or websites. If the document looks like a scam, say so plainly and tell the reader not to click, call, reply or pay.`;

export interface EnhanceOptions {
  language: string;
  readingLevel: Analysis["readingLevel"];
  /** Translates rules text when the model's version fails the number check (e.g. Sarvam translate). */
  translate?: (text: string) => Promise<string>;
  /** The reader's day, used to read dates written without a year. */
  now?: Date;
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
 "riskRewrites": [{"id","title","explanation","suggestion"}], "deadlineLabels": [{"id","label"}], "scamConcern": {"reason","quote"}|null}

<document>
${text}
</document>`;

  const ai = await provider.json({ system: SYSTEM, user, schema: AiAnalysisSchema });
  return guardNumbers(merge(text, rules, ai, provider, opts), rules, text, opts);
}

/** Stand-ins for an AI-found flag whose own words failed the number check. Its quote is still exact. */
const FLAG_TITLE = "Worth a closer look";
const SCAM_REASON = "This part is worded the way scams often are";
const FLAG_EXPLANATION = "This part of the document may matter to you. Read it closely and ask the sender what it means.";

/**
 * Replace any AI-written field that mentions a number found in neither the
 * document nor the rules findings. Wrong dates and amounts are the most
 * harmful mistake a model can make here, so the rules text wins. Each field is
 * judged on its own: one bad sentence never costs the reader the good ones.
 */
async function guardNumbers(out: Analysis, rules: Analysis, text: string, opts: EnhanceOptions): Promise<Analysis> {
  const allowed = allowedNumbers([
    text,
    JSON.stringify(rules.facts),
    ...rules.deadlines.flatMap((d) => [d.date, formatDate(d.date), d.label]),
    ...rules.money.map((m) => `${m.amount}`),
    `${rules.scam.score} 100`,
  ]);
  /** `own` is the rules wording this field was rewritten from: its numbers are fine here, though not elsewhere. */
  const bad = (s: string, ...own: (string | undefined)[]) => {
    const extra = allowedNumbers(own.filter((x) => x !== undefined));
    return unsupportedNumbers(s, allowed).some((n) => !extra.has(n));
  };
  const fallback = async (s: string) => {
    if (opts.language === "en" || !opts.translate) return s;
    try {
      return await opts.translate(s);
    } catch {
      return s;
    }
  };
  const replaced: string[] = [];
  /** The AI's words when their numbers check out, otherwise the rules' words. */
  const keep = async (field: string, ai: string, rule: string) => {
    if (!bad(ai, rule)) return ai;
    replaced.push(field);
    return fallback(rule);
  };
  const translated = (actions: Analysis["actions"]) => Promise.all(actions.map(async (a) => ({ ...a, text: await fallback(a.text) })));

  // Due dates must be a date the rules found or one written in the document.
  const dates = new Set([
    ...rules.deadlines.map((d) => d.date),
    ...rules.actions.flatMap((a) => a.dueDate ?? []),
    ...findDates(text, opts.now).map((d) => d.iso),
  ]);
  const ruleActions = rules.actions.map((a) => a.text);
  const goodActions = out.actions.filter((a) => !bad(a.text, ...ruleActions)).map((a) => ({ ...a, dueDate: a.dueDate && dates.has(a.dueDate) ? a.dueDate : undefined }));
  let actions: Analysis["actions"] = goodActions;
  if (goodActions.length < out.actions.length) {
    replaced.push("actions");
    // An urgent step that was dropped is covered by the rules' own urgent steps.
    const urgent = rules.actions.filter((a) => a.priority === "high");
    if (!goodActions.length) actions = await translated(rules.actions);
    else if (urgent.length && !goodActions.some((a) => a.priority === "high")) actions = [...(await translated(urgent)), ...goodActions];
    actions = actions.map((a, i) => ({ ...a, id: `a-${i}` }));
  }

  let questions = out.questions.filter((q) => !bad(q, ...rules.questions));
  if (!questions.length && out.questions.length) questions = await Promise.all(rules.questions.map(fallback));

  const risks = await Promise.all(
    out.risks.map(async (r): Promise<Risk | null> => {
      const rule = rules.risks.find((x) => x.id === r.id);
      if (rule) {
        return {
          ...r,
          title: await keep("risk title", r.title, rule.title),
          explanation: await keep("risk explanation", r.explanation, rule.explanation),
          suggestion: r.suggestion && rule.suggestion ? await keep("risk suggestion", r.suggestion, rule.suggestion) : rule.suggestion,
        };
      }
      const [title, explanation] = [bad(r.title), bad(r.explanation)];
      if (title && explanation) return null;
      return {
        ...r,
        title: title ? await fallback(FLAG_TITLE) : r.title,
        explanation: explanation ? await fallback(FLAG_EXPLANATION) : r.explanation,
        suggestion: r.suggestion && !bad(r.suggestion) ? r.suggestion : undefined,
      };
    }),
  );

  const scam = {
    ...out.scam,
    signals: await Promise.all(out.scam.signals.map(async (s) => (s.id === "ai" && bad(s.title) ? { ...s, title: await fallback(SCAM_REASON) } : s))),
  };

  const result: Analysis = {
    ...out,
    scam,
    title: await keep("title", out.title, rules.title),
    summary: await keep("summary", out.summary, rules.summary),
    bottomLine: await keep("bottomLine", out.bottomLine, rules.bottomLine),
    actions,
    questions,
    risks: risks.filter((r) => r !== null),
    deadlines: await Promise.all(
      out.deadlines.map(async (d) => ({ ...d, label: await keep("deadline label", d.label, rules.deadlines.find((x) => x.id === d.id)?.label ?? "") })),
    ),
  };
  if (replaced.length) console.warn(`AI text replaced after number check: ${replaced.join(", ")}`);
  return result;
}

/**
 * The model may raise the scam verdict by one step, never lower it, and only
 * with a phrase that is really in the message. One step means the model alone
 * cannot call a document a scam: with nothing from the rules it says "be careful".
 */
export function secondOpinion(text: string, rules: Analysis["scam"], concern: AiAnalysis["scamConcern"]): Analysis["scam"] {
  if (!concern || rules.verdict === "likely_scam") return rules;
  const quote = concern.quote.trim();
  const reason = concern.reason.trim();
  const start = text.indexOf(quote);
  if (quote.length < 4 || start < 0 || !reason) return rules;
  const verdict = rules.verdict === "be_careful" ? "likely_scam" : "be_careful";
  return {
    score: Math.max(rules.score, SCAM_THRESHOLDS[verdict]),
    verdict,
    signals: [...rules.signals, { id: "ai", title: reason, weight: SCAM_THRESHOLDS[verdict] - rules.score, evidence: { quote, start, end: start + quote.length } }],
  };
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

  const scam = secondOpinion(text, rules.scam, ai.scamConcern);

  // As in the rules: a scam has no real deadline, amount due or terms to act on.
  const isScam = scam.verdict === "likely_scam";
  const raised = isScam && rules.scam.verdict !== "likely_scam";

  const labels = new Map(ai.deadlineLabels.map((d) => [d.id, d.label]));

  // A scam verdict from the rules stays the headline even if the model is less alarmed.
  const keepRulesHeadline = rules.scam.verdict === "likely_scam" && opts.language === "en";

  return {
    ...rules,
    docType: rules.docType === "other" ? ai.docType : rules.docType,
    title: ai.title || rules.title,
    summary: keepRulesHeadline ? rules.summary : ai.summary || rules.summary,
    bottomLine: keepRulesHeadline ? rules.bottomLine : raised && opts.language === "en" ? SCAM_BOTTOM_LINE : ai.bottomLine || rules.bottomLine,
    actions: ai.actions.length
      ? ai.actions.map((a, i) => ({
          id: `a-${i}`,
          text: a.text,
          priority: a.priority,
          dueDate: a.dueDate ?? undefined,
        }))
      : rules.actions,
    questions: ai.questions.length ? ai.questions.slice(0, 6) : rules.questions,
    risks: isScam ? risks.filter((r) => r.rule === "loan_app_harassment") : risks,
    scam,
    money: isScam ? rules.money.map((m) => (m.kind === "due" ? { ...m, kind: "other" as const } : m)) : rules.money,
    facts: isScam ? rules.facts.filter((f) => !["Amount due", "Next date"].includes(f.label)) : rules.facts,
    deadlines: isScam ? [] : rules.deadlines.map((d) => ({ ...d, label: labels.get(d.id) || d.label })),
    sources: ["rules", "ai"],
    model: provider.model,
    language: opts.language,
    readingLevel: opts.readingLevel,
  };
}
