import { rateLimit, tooMany } from "@/lib/server/rate-limit";
import { NextResponse } from "next/server";
import { z } from "zod";
import { AnalysisSchema } from "@/lib/analysis/types";
import { LANGUAGES } from "@/lib/analysis/request";
import { getProvider } from "@/lib/llm/provider";
import { LETTER_KINDS, templateLetter, type LetterKind } from "@/lib/letters";

export const maxDuration = 60;

const Body = z.object({
  kind: z.enum(LETTER_KINDS.map((k) => k.id) as [LetterKind, ...LetterKind[]]),
  analysis: AnalysisSchema,
  yourName: z.string().max(120).optional(),
  notes: z.string().max(2000).optional(),
  language: z.string().max(8).default("en"),
});

const Letter = z.object({ subject: z.string(), body: z.string() });

export async function POST(req: Request) {
  if (!rateLimit(req, "letter", 20, 10 * 60_000)) return tooMany();
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const { kind, analysis, yourName, notes, language } = parsed.data;
  const template = templateLetter(kind, analysis, { yourName, notes });
  const provider = getProvider();
  if (!provider) return NextResponse.json({ ...template, source: "template" });

  const label = LETTER_KINDS.find((k) => k.id === kind)!.label;
  const langLabel = LANGUAGES.find((l) => l.code === language)?.label ?? "English";
  try {
    const out = await provider.json({
      system:
        "You write short, firm, polite letters that ordinary people send to companies and agencies. Use only facts given to you. Keep placeholders in square brackets for anything you do not know (account numbers, addresses, phone). Never invent laws, reference numbers or deadlines. Plain text only, no markdown.",
      schema: Letter,
      maxTokens: 4000,
      user: `Write a letter to: ${label}. Write it in ${langLabel}.
Sender name: ${yourName?.trim() || "[Your name]"}
Extra details from the sender: ${notes?.trim() || "none"}

What we know about the document (JSON):
${JSON.stringify({
  title: analysis.title,
  facts: analysis.facts,
  deadlines: analysis.deadlines.map((d) => ({ date: d.date, label: d.label })),
  amounts: analysis.money.filter((m) => m.kind === "due" || m.kind === "fee").map((m) => ({ label: m.label, amount: m.amount, currency: m.currency })),
  issues: analysis.risks.map((r) => ({ title: r.title, quote: r.evidence.quote })),
})}

Start from this template and improve it so it fits the facts:
${template.body}

Return JSON: {"subject": string, "body": string}`,
    });
    return NextResponse.json({ ...out, source: "ai", model: provider.model });
  } catch (err) {
    console.error("Letter failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ ...template, source: "template" });
  }
}
