import { NextResponse, connection } from "next/server";
import { providerStatus } from "@/lib/llm/provider";

export async function GET() {
  // Read configuration per request, not at build time.
  await connection();
  return NextResponse.json(providerStatus());
}
