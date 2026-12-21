import { describe, expect, it } from "vitest";
import { extractDomainIndicators } from "@/lib/indicators";
import { isReportable, lookup, recordReport } from "@/lib/scam-graph";
import { isTrustedDomain } from "@/lib/trusted-domains";

describe("trusted domains", () => {
  it.each(["hdfcbank.com", "netbanking.hdfcbank.com", "SBI.co.in", "irs.gov", "incometax.gov.in", "epfindia.nic.in", "icici.bank.in", "docs.google.com", "verizon.com", "gov.uk", "web.app"])(
    "covers %s",
    (d) => expect(isTrustedDomain(d)).toBe(true),
  );
  it.each(["hdfcbank.com.verify.co", "sbi-kyc-update.in-verify.co", "irs-gov.com", "irs.gov.refund.top", "myhdfcbank.com", "gov.in.net", "sbi-kyc.web.app", "ezpass-tollpay.top", "com", "co.in"])(
    "does not cover %s",
    (d) => expect(isTrustedDomain(d)).toBe(false),
  );

  it("reports the fake site and not the real one named beside it", () => {
    const text = "Your HDFC account is blocked. Real site https://www.hdfcbank.com/x, verify at http://hdfcbank.com.verify.co/login or write to [email]@rbi.org.in";
    expect(extractDomainIndicators(text).map((i) => i.key)).toEqual(["domain:hdfcbank.com.verify.co"]);
  });

  it("blocks keys that name a real domain, and leaves phones and short links alone", () => {
    expect(isReportable("domain:chase.com")).toBe(false);
    expect(isReportable("email:alerts.chase.com")).toBe(false);
    expect(isReportable("domain:chase.com.top")).toBe(true);
    expect(isReportable("domain:bit.ly/abc")).toBe(true);
    expect(isReportable(`phone:${"a".repeat(32)}`)).toBe(true);
  });

  // Neither call reaches a database: there is nothing left to store or look up.
  it("refuses a scam report that names only a real bank, and ignores one on lookup", async () => {
    const text = "URGENT: your account will be BLOCKED today. Verify now at https://www.hdfcbank.com/login and share the OTP immediately. Pay the fee with a gift card.";
    expect(await recordReport({ text, phones: [] })).toEqual({ ok: false, reason: "There is nothing in this message to report." });
    expect(await lookup(["domain:hdfcbank.com", "email:sbi.co.in"])).toEqual([]);
  });
});
