import type { MetadataRoute } from "next";

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://plainly.pallabdas.me";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/app", "/dashboard", "/compare", "/scams", "/practice", "/guides", "/vault", "/privacy", "/developers"].map((path) => ({
    url: `${BASE}${path}`,
    changeFrequency: "weekly",
    priority: path === "" ? 1 : 0.7,
  }));
}
