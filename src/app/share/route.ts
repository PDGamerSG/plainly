import { NextResponse } from "next/server";

/**
 * Shares are handled on the device by the service worker (public/sw.js), so
 * this only runs if the worker is missing. The body is never read: a shared
 * document must not reach the server before its details are masked.
 */
export function POST() {
  return new NextResponse(null, { status: 303, headers: { location: "/app?shared=failed" } });
}

export function GET() {
  return new NextResponse(null, { status: 303, headers: { location: "/app" } });
}
