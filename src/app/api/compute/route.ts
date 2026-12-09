import { rateLimit, tooMany } from "@/lib/server/rate-limit";
import { NextResponse } from "next/server";
import { z } from "zod";

const Body = z.object({ query: z.string().min(1).max(300) });

/** Verifies a calculation with the Wolfram|Alpha LLM API. */
export async function POST(req: Request) {
  if (!rateLimit(req, "compute", 40, 10 * 60_000)) return tooMany();
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const appid = process.env.WOLFRAM_APP_ID;
  if (!appid) return NextResponse.json({ error: "Wolfram|Alpha is not configured." }, { status: 501 });

  const url = new URL("https://www.wolframalpha.com/api/v1/llm-api");
  url.searchParams.set("input", parsed.data.query);
  url.searchParams.set("maxchars", "1200");
  try {
    const res = await fetch(url, {
      headers: { authorization: `Bearer ${appid}` },
      signal: AbortSignal.timeout(20_000),
    });
    const body = await res.text();
    if (!res.ok) return NextResponse.json({ error: body.slice(0, 200) || `Wolfram|Alpha returned ${res.status}.` }, { status: 502 });
    const result = /Result:\s*\n?([^\n]+)/i.exec(body)?.[1]?.trim() ?? /Decimal approximation:\s*\n?([^\n]+)/i.exec(body)?.[1]?.trim();
    return NextResponse.json({ result: result ?? body.split("\n").find((l) => l.trim())?.trim(), raw: body.slice(0, 1200) });
  } catch {
    return NextResponse.json({ error: "Could not reach Wolfram|Alpha." }, { status: 504 });
  }
}
