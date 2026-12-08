import { NextResponse } from "next/server";
import { analyzeWithRules, redact } from "@/lib/analysis";
import { AnalyzeRequestSchema } from "@/lib/analysis/request";

export async function POST(req: Request) {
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
  const analysis = analyzeWithRules(text, { now, redactionCount: input.redactionCount + redactions.length });
  return NextResponse.json({ analysis, text });
}
