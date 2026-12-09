/**
 * Scam indicators: the parts of a message that identify who sent it
 * (link domains, sender email domains, phone numbers). Phone numbers are
 * hashed in the browser, so only a fingerprint ever leaves the device.
 */

import type { Redaction } from "@/lib/analysis";

export type IndicatorKind = "domain" | "email_domain" | "phone";

export interface Indicator {
  kind: IndicatorKind;
  /** Stable key stored in the graph, e.g. "domain:sbi-kyc-update.in-verify.co" or "phone:<hash>". */
  key: string;
  /** Safe to show: a domain, or the last digits of a phone number. */
  display: string;
}

/** Well-known domains that appear in genuine mail; never treated as indicators. */
const COMMON = new Set([
  "gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "icloud.com", "proton.me",
  "google.com", "apple.com", "microsoft.com", "amazon.com", "irs.gov", "ftc.gov", "gov.uk", "gov.in",
]);

const URL_RE = /\b(?:https?:\/\/|www\.)([a-z0-9-]+(?:\.[a-z0-9-]+)+)(\/[A-Za-z0-9_-]{1,40})?/gi;

/** Link shorteners are shared by everyone, so the short link itself is the indicator, not the domain. */
const SHORTENERS = new Set(["bit.ly", "tinyurl.com", "t.co", "goo.gl", "is.gd", "cutt.ly", "rb.gy", "ow.ly", "shorturl.at", "rebrand.ly", "t.ly"]);
const EMAIL_DOMAIN_RE = /@([a-z0-9-]+(?:\.[a-z0-9-]+)+)/gi;

const clean = (d: string) => d.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");

async function sha256(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Last ten digits, so "+91 98765 43210" and "098765 43210" match. */
export const phoneDigits = (raw: string) => raw.replace(/\D/g, "").slice(-10);

/** Link and sender domains in masked text. Pure, so the server can recompute it. */
export function extractDomainIndicators(maskedText: string): Indicator[] {
  const out = new Map<string, Indicator>();
  for (const m of maskedText.matchAll(URL_RE)) {
    const d = clean(m[1]);
    if (COMMON.has(d)) continue;
    if (SHORTENERS.has(d)) {
      if (!m[2]) continue;
      const link = `${d}${m[2]}`;
      out.set(`domain:${link}`, { kind: "domain", key: `domain:${link}`, display: link });
    } else out.set(`domain:${d}`, { kind: "domain", key: `domain:${d}`, display: d });
  }
  for (const m of maskedText.matchAll(EMAIL_DOMAIN_RE)) {
    const d = clean(m[1]);
    if (!COMMON.has(d) && !out.has(`domain:${d}`))
      out.set(`email:${d}`, { kind: "email_domain", key: `email:${d}`, display: d });
  }
  return [...out.values()].slice(0, 10);
}

export async function extractIndicators(maskedText: string, redactions: Redaction[] = []): Promise<Indicator[]> {
  const out = new Map<string, Indicator>(extractDomainIndicators(maskedText).map((i) => [i.key, i]));
  for (const r of redactions.filter((x) => x.type === "phone")) {
    const digits = phoneDigits(r.original);
    if (digits.length < 7) continue;
    const key = `phone:${(await sha256(`plainly-phone:${digits}`)).slice(0, 32)}`;
    out.set(key, { kind: "phone", key, display: `••••${digits.slice(-4)}` });
  }
  return [...out.values()].slice(0, 12);
}
