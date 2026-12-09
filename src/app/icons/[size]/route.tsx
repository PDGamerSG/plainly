import { ImageResponse } from "next/og";
import { Mark } from "@/lib/og/mark";

const SIZES = [192, 512] as const;

export function generateStaticParams() {
  return SIZES.map((s) => ({ size: String(s) }));
}

export async function GET(_req: Request, ctx: RouteContext<"/icons/[size]">) {
  const { size } = await ctx.params;
  const px = SIZES.find((s) => String(s) === size) ?? 192;
  return new ImageResponse(<Mark size={px} />, { width: px, height: px });
}
