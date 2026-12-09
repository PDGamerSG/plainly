/**
 * Sarvam AI: translation, speech and transcription for Indian languages.
 * Server-only. Turned on by SARVAM_API_KEY. Only masked text is sent.
 * Docs: https://docs.sarvam.ai
 */

const BASE = (process.env.SARVAM_BASE_URL || "https://api.sarvam.ai").replace(/\/$/, "");

/** Languages Sarvam covers well for both translation and speech. */
export const INDIC_LANGUAGES = [
  { code: "hi-IN", label: "हिन्दी (Hindi)" },
  { code: "bn-IN", label: "বাংলা (Bengali)" },
  { code: "ta-IN", label: "தமிழ் (Tamil)" },
  { code: "te-IN", label: "తెలుగు (Telugu)" },
  { code: "kn-IN", label: "ಕನ್ನಡ (Kannada)" },
  { code: "ml-IN", label: "മലയാളം (Malayalam)" },
  { code: "mr-IN", label: "मराठी (Marathi)" },
  { code: "gu-IN", label: "ગુજરાતી (Gujarati)" },
  { code: "pa-IN", label: "ਪੰਜਾਬੀ (Punjabi)" },
  { code: "od-IN", label: "ଓଡ଼ିଆ (Odia)" },
  { code: "en-IN", label: "English (India)" },
] as const;

export type IndicCode = (typeof INDIC_LANGUAGES)[number]["code"];
export const INDIC_CODES = INDIC_LANGUAGES.map((l) => l.code) as [IndicCode, ...IndicCode[]];

/** Map the app's short codes ("hi", "ta") to Sarvam's ("hi-IN"). */
export function toSarvamCode(short: string): IndicCode | undefined {
  const hit = INDIC_LANGUAGES.find((l) => l.code.startsWith(`${short}-`));
  return hit?.code;
}

export const sarvamEnabled = () => Boolean(process.env.SARVAM_API_KEY);

function headers(json = true): HeadersInit {
  const h: Record<string, string> = { "api-subscription-key": process.env.SARVAM_API_KEY ?? "" };
  if (json) h["content-type"] = "application/json";
  return h;
}

async function check(res: Response, what: string) {
  if (res.ok) return;
  const body = await res.text().catch(() => "");
  throw new Error(`Sarvam ${what} failed (${res.status}): ${body.slice(0, 200)}`);
}

/** Split text into pieces under `max` characters, keeping sentences whole where possible. */
export function chunk(text: string, max: number): string[] {
  const sentences = text.match(/[^.!?।\n]+(?:[.!?।]+|\n+|$)\s*/g) ?? [text];
  const out: string[] = [];
  let cur = "";
  for (let s of sentences) {
    while (s.length > max) {
      if (cur.trim()) out.push(cur.trim());
      cur = "";
      out.push(s.slice(0, max).trim());
      s = s.slice(max);
    }
    if (cur.length + s.length > max) {
      if (cur.trim()) out.push(cur.trim());
      cur = "";
    }
    cur += s;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/**
 * sarvam-translate:v1 rejects "auto" as a source, so pass the language the
 * text is actually in. Plainly's own output is English unless the AI layer
 * wrote it in another language.
 */
export async function translate(text: string, target: IndicCode, signal?: AbortSignal, source: IndicCode = "en-IN"): Promise<string> {
  const model = process.env.SARVAM_TRANSLATE_MODEL || "sarvam-translate:v1";
  if (source === target) return text;
  const parts = chunk(text, 900);
  const out: string[] = [];
  for (const input of parts) {
    const res = await fetch(`${BASE}/translate`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ input, source_language_code: source, target_language_code: target, model }),
      signal,
    });
    await check(res, "translate");
    const data = (await res.json()) as { translated_text?: string };
    out.push(data.translated_text ?? "");
  }
  return out.join("\n\n");
}

/** Returns base64-encoded WAV clips, one per chunk, to play in order. */
export async function speak(text: string, language: IndicCode, signal?: AbortSignal): Promise<string[]> {
  const model = process.env.SARVAM_TTS_MODEL || "bulbul:v3";
  const speaker = process.env.SARVAM_TTS_SPEAKER || undefined;
  const clips: string[] = [];
  for (const piece of chunk(text, 1500).slice(0, 4)) {
    const res = await fetch(`${BASE}/text-to-speech`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ text: piece, language_code: language, model, ...(speaker ? { speaker } : {}), pace: 0.95 }),
      signal,
    });
    await check(res, "text-to-speech");
    const data = (await res.json()) as { audios?: string[] };
    clips.push(...(data.audios ?? []));
  }
  return clips;
}

export async function transcribe(
  audio: Blob,
  fileName: string,
  signal?: AbortSignal,
): Promise<{ transcript: string; language?: string }> {
  const form = new FormData();
  form.append("file", audio, fileName);
  form.append("model", process.env.SARVAM_STT_MODEL || "saaras:v3");
  form.append("mode", "transcribe");
  const res = await fetch(`${BASE}/speech-to-text`, { method: "POST", headers: headers(false), body: form, signal });
  await check(res, "speech-to-text");
  const data = (await res.json()) as { transcript?: string; language_code?: string };
  return { transcript: data.transcript ?? "", language: data.language_code };
}
