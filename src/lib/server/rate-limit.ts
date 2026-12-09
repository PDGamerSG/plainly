/**
 * Small in-memory rate limiter for public routes that write data or call
 * paid APIs. Limits are per server instance; behind a fleet this is a
 * speed bump, not a guarantee, so routes also validate and cap their work.
 */

/**
 * Client IP from headers the edge sets, not ones a client can add.
 * Render runs behind Cloudflare, which overwrites True-Client-IP and
 * CF-Connecting-IP with the real address. A raw X-Forwarded-For may carry
 * client-supplied entries before the real one, so it is used only as a
 * last resort, and then only its last hop.
 */
export function clientIp(req: Request): string {
  const h = req.headers;
  const trusted = h.get("true-client-ip") ?? h.get("cf-connecting-ip") ?? h.get("x-real-ip");
  if (trusted) return trusted.split(",")[0].trim();
  const xff = h.get("x-forwarded-for");
  if (xff) return xff.split(",").at(-1)!.trim();
  return "local";
}

const buckets = new Map<string, number[]>();
let sweeps = 0;

/** Returns true when the request is allowed. */
export function rateLimit(req: Request, name: string, limit: number, windowMs: number): boolean {
  const key = `${name}:${clientIp(req)}`;
  const now = Date.now();
  const recent = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    buckets.set(key, recent);
    return false;
  }
  recent.push(now);
  buckets.set(key, recent);
  // Drop idle keys now and then so the map cannot grow without bound.
  if (++sweeps % 500 === 0) {
    for (const [k, v] of buckets) if (!v.some((t) => now - t < 3_600_000)) buckets.delete(k);
  }
  return true;
}

export const tooMany = () =>
  Response.json({ error: "Too many requests. Try again in a little while." }, { status: 429, headers: { "retry-after": "60" } });
