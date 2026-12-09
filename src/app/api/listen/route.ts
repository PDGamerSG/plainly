import { NextResponse } from "next/server";
import { rateLimit, tooMany } from "@/lib/server/rate-limit";
import { sarvamEnabled, transcribe } from "@/lib/sarvam";

const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(req: Request) {
  if (!sarvamEnabled()) return NextResponse.json({ error: "Voice input is not configured." }, { status: 503 });
  if (!rateLimit(req, "sarvam-listen", 20, 10 * 60_000)) return tooMany();
  const form = await req.formData().catch(() => null);
  const file = form?.get("audio");
  if (!(file instanceof Blob) || file.size === 0) return NextResponse.json({ error: "No audio received." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Recording is too long. Keep it under a minute." }, { status: 413 });
  try {
    const name = file instanceof File && file.name ? file.name : "question.webm";
    const result = await transcribe(file, name, AbortSignal.timeout(45_000));
    return NextResponse.json(result);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not understand the recording. Try again or type it." }, { status: 502 });
  }
}
