import { rateLimit, tooMany } from "@/lib/server/rate-limit";
import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzeWithRules, redact, todayIso } from "@/lib/analysis";
import { MAX_CHARS, LANGUAGES } from "@/lib/analysis/request";
import { getProvider } from "@/lib/llm/provider";
import { answerFromReport, MAX_QUESTION, retrieve } from "@/lib/ask";

export const maxDuration = 60;

const Body = z.object({
  text: z.string().min(1).max(MAX_CHARS),
  question: z.string().min(2).max(MAX_QUESTION),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) })).max(12).default([]),
  language: z.string().max(8).default("en"),
  /** What Plainly already found in this document (flag titles and explanations), so answers can build on it. */
  findings: z.array(z.string().max(500)).max(12).default([]),
});

const Answer = z.object({
  answer: z.string(),
  quotes: z.array(z.string()),
  inDocument: z.boolean(),
});

const SYSTEM = `You answer questions about one document for an ordinary person. Personal details in the document are masked.
Answer only from the document and from the findings listed with it, which were worked out from the same document.
When the document does not state a reason but shows the facts (for example the same charge on the same date twice), say what it shows and what that most likely means, call it a possible reason, and say who can confirm it.
If neither the document nor the findings cover the question, reply that the document does not say, set inDocument to false, and suggest who to ask.
Support your answer with up to 3 short quotes copied exactly, character for character, from the document.
Keep answers short and plain. Do not give legal, medical or tax advice beyond explaining the document.`;

export async function POST(req: Request) {
  if (!rateLimit(req, "ask", 40, 10 * 60_000)) return tooMany();
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const { question, history, language, findings } = parsed.data;
  const text = redact(parsed.data.text).text;

  const provider = getProvider();
  const offline = () => {
    const known = answerFromReport(analyzeWithRules(text), question, todayIso());
    if (known) return { answer: known.answer, quotes: [known.quote], inDocument: true, source: "rules" as const };
    const quotes = retrieve(text, question);
    return {
      answer: quotes.length
        ? "Here is what the document says that relates to your question:"
        : "I couldn't find anything in the document about that. Try different words, or ask the sender directly.",
      quotes,
      inDocument: quotes.length > 0,
      source: "rules" as const,
    };
  };
  if (!provider) return NextResponse.json(offline());

  const langLabel = LANGUAGES.find((l) => l.code === language)?.label ?? "English";
  const convo = history.map((h) => `${h.role === "user" ? "Reader" : "Plainly"}: ${h.content}`).join("\n");
  try {
    const out = await provider.json({
      system: SYSTEM,
      schema: Answer,
      maxTokens: 4000,
      user: `Answer in ${langLabel}.\n\n<document>\n${text}\n</document>\n\n${findings.length ? `Findings:\n${findings.map((f) => `- ${f}`).join("\n")}\n\n` : ""}${convo ? `Conversation so far:\n${convo}\n\n` : ""}Question: ${question}\n\nReturn JSON: {"answer": string, "quotes": [string], "inDocument": boolean}`,
    });
    // Only keep quotes that really appear in the document.
    const quotes = out.quotes.map((q) => q.trim()).filter((q) => q.length > 3 && text.includes(q)).slice(0, 3);
    return NextResponse.json({ answer: out.answer, quotes, inDocument: out.inDocument, source: "ai", model: provider.model });
  } catch (err) {
    console.error("Ask failed:", err instanceof Error ? err.message : err);
    return NextResponse.json(offline());
  }
}
