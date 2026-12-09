import { NextResponse } from "next/server";
import { ReportSchema, graphEnabled, recordReport } from "@/lib/scam-graph";
import { rateLimit, tooMany } from "@/lib/server/rate-limit";

export async function POST(req: Request) {
  if (!graphEnabled()) return NextResponse.json({ error: "Scam graph is not configured." }, { status: 503 });
  if (!rateLimit(req, "graph-report", 10, 60 * 60_000)) return tooMany();
  const parsed = ReportSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid report." }, { status: 400 });
  try {
    const result = await recordReport(parsed.data);
    if (!result.ok) return NextResponse.json({ error: result.reason }, { status: 422 });
    return NextResponse.json({ id: result.id });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not save the report." }, { status: 502 });
  }
}
