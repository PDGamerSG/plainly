import { NextResponse } from "next/server";
import { providerStatus } from "@/lib/llm/provider";

export async function GET() {
  return NextResponse.json(providerStatus());
}
