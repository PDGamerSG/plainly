import { NextResponse } from "next/server";
import { rateLimit, tooMany } from "@/lib/server/rate-limit";
import { z } from "zod";
import { INDIC_CODES, sarvamEnabled, speak } from "@/lib/sarvam";

const Body = z.object({
  text: z.string().min(1).max(6000),
  language: z.enum(INDIC_CODES),
});

export async function POST(req: Request) {
  if (!sarvamEnabled()) return NextResponse.json({ error: "Voice is not configured." }, { status: 503 });
  if (!rateLimit(req, "sarvam-speak", 20, 10 * 60_000)) return tooMany();
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  try {
    const audios = await speak(parsed.data.text, parsed.data.language, AbortSignal.timeout(45_000));
    return NextResponse.json({ audios, format: "wav" });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not create audio. Try again." }, { status: 502 });
  }
}
