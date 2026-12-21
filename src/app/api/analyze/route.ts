import { rateLimit, tooMany } from "@/lib/server/rate-limit";
import { NextResponse } from "next/server";
import { analyzeWithRules, redact } from "@/lib/analysis";
import { AnalyzeRequestSchema } from "@/lib/analysis/request";
import { getProvider } from "@/lib/llm/provider";
import { enhanceWithAi } from "@/lib/llm/enhance";
import { sarvamEnabled, toSarvamCode, translate } from "@/lib/sarvam";

export const maxDuration = 60;

export async function POST(req: Request) {
  if (!rateLimit(req, "analyze", 30, 10 * 60_000)) return tooMany();
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const parsed = AnalyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  }
  const input = parsed.data;
  // Defence in depth: the browser already masked personal data; mask again in case a client did not.
  const { text, redactions } = redact(input.text);
  const now = input.today ? new Date(input.today + "T12:00:00") : new Date();
  const rules = analyzeWithRules(text, { now, redactionCount: input.redactionCount + redactions.length });

  const provider = input.useAi ? getProvider() : null;
  if (!provider) return NextResponse.json({ analysis: rules, text });

  try {
    const target = toSarvamCode(input.language);
    const analysis = await enhanceWithAi(provider, text, rules, {
      language: input.language,
      readingLevel: input.readingLevel,
      now,
      translate:
        sarvamEnabled() && target && target !== "en-IN"
          ? (t) => translate(t, target, AbortSignal.timeout(20_000))
          : undefined,
    });
    return NextResponse.json({ analysis, text });
  } catch (err) {
    console.error("AI enhancement failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({
      analysis: rules,
      text,
      warning: "The AI explanation is unavailable right now, so this uses the built-in rules engine.",
    });
  }
}
