import { NextResponse } from "next/server";
import { rateLimit, tooMany } from "@/lib/server/rate-limit";
import { z } from "zod";
import { INDIC_CODES, sarvamEnabled, translate } from "@/lib/sarvam";

const Body = z.object({
  text: z.string().min(1).max(6000),
  target: z.enum(INDIC_CODES),
  /** Language the text is in; defaults to English. */
  source: z.enum(INDIC_CODES).optional(),
});

export async function POST(req: Request) {
  if (!sarvamEnabled()) return NextResponse.json({ error: "Translation is not configured." }, { status: 503 });
  if (!rateLimit(req, "sarvam-translate", 30, 10 * 60_000)) return tooMany();
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  try {
    const text = await translate(parsed.data.text, parsed.data.target, AbortSignal.timeout(30_000), parsed.data.source ?? "en-IN");
    return NextResponse.json({ text, provider: "sarvam" });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Translation failed. Try again." }, { status: 502 });
  }
}
