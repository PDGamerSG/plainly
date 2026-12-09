import { NextResponse } from "next/server";
import { ReportSchema, graphEnabled, recordReport } from "@/lib/scam-graph";

// Best-effort limit per server instance; a shared store would be needed at scale.
const hits = new Map<string, number[]>();
const LIMIT = 10;
const WINDOW_MS = 60 * 60 * 1000;

function allowed(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= LIMIT) return false;
  recent.push(now);
  hits.set(ip, recent);
  return true;
}

export async function POST(req: Request) {
  if (!graphEnabled()) return NextResponse.json({ error: "Scam graph is not configured." }, { status: 503 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!allowed(ip)) return NextResponse.json({ error: "Too many reports. Try again later." }, { status: 429 });
  const parsed = ReportSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid report." }, { status: 400 });
  if (parsed.data.verdict === "likely_safe") return NextResponse.json({ error: "Only suspicious messages can be reported." }, { status: 400 });
  try {
    const id = await recordReport(parsed.data);
    return NextResponse.json({ id });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not save the report." }, { status: 502 });
  }
}
