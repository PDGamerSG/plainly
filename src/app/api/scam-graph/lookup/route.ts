import { NextResponse } from "next/server";
import { LookupSchema, graphEnabled, lookup, totals } from "@/lib/scam-graph";
import { rateLimit, tooMany } from "@/lib/server/rate-limit";

export async function POST(req: Request) {
  if (!graphEnabled()) return NextResponse.json({ error: "Scam graph is not configured." }, { status: 503 });
  if (!rateLimit(req, "graph-lookup", 60, 10 * 60_000)) return tooMany();
  const parsed = LookupSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  try {
    const [matches, stats] = await Promise.all([lookup(parsed.data.keys), totals()]);
    return NextResponse.json({ matches, stats });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Scam graph is unavailable right now." }, { status: 502 });
  }
}
