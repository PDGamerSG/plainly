import { describe, expect, it } from "vitest";
import { clientIp, rateLimit } from "@/lib/server/rate-limit";

const req = (headers: Record<string, string>) => new Request("http://x/api", { headers });

describe("rate limit", () => {
  it("ignores client-supplied forwarded-for entries", () => {
    expect(clientIp(req({ "x-forwarded-for": "1.1.1.1, 9.9.9.9" }))).toBe("9.9.9.9");
    expect(clientIp(req({ "x-forwarded-for": "1.1.1.1", "x-real-ip": "8.8.8.8" }))).toBe("8.8.8.8");
  });

  it("blocks after the limit and does not reset when the spoofed header changes", () => {
    const base = { "x-real-ip": "7.7.7.7" };
    for (let i = 0; i < 3; i++) expect(rateLimit(req({ ...base, "x-forwarded-for": `${i}.0.0.1` }), "t", 3, 60_000)).toBe(true);
    expect(rateLimit(req({ ...base, "x-forwarded-for": "5.5.5.5" }), "t", 3, 60_000)).toBe(false);
  });
});
