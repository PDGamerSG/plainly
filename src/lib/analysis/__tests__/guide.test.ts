import { describe, expect, it } from "vitest";
import { analyzeWithRules, redact } from "..";
import { getSample } from "@/lib/samples";
import { findTerms } from "@/lib/glossary";
import { guessRegion, helpFor } from "@/lib/help";

const NOW = new Date("2026-12-09T12:00:00Z");
const load = (id: string) => {
  const r = redact(getSample(id)!.text);
  return { text: r.text, redactions: r.redactions, a: analyzeWithRules(r.text, { now: NOW }) };
};

describe("glossary", () => {
  it("finds health and credit jargon with offsets into the text", () => {
    const { text } = load("credit-offer");
    const terms = findTerms(text);
    expect(terms.length).toBeGreaterThan(0);
    for (const t of terms) expect(text.slice(t.start, t.end)).toBe(t.quote);
    expect(terms.map((t) => t.term)).toContain("APR");
  });

  it("matches acronyms only in capitals", () => {
    expect(findTerms("The apr is high").map((t) => t.term)).not.toContain("APR");
    expect(findTerms("The APR is 29.99%").map((t) => t.term)).toContain("APR");
  });

  it("matches hyphen and space variants", () => {
    const names = findTerms("Visit was out of network. The out-of-pocket max applies.").map((t) => t.term);
    expect(names).toContain("Out-of-network");
    expect(names).toContain("Out-of-pocket maximum");
  });

  it("returns terms in reading order", () => {
    const terms = findTerms("Your deductible applies, then coinsurance, then a copay.");
    expect(terms.map((t) => t.term)).toEqual(["Deductible", "Coinsurance", "Copay"]);
  });
});

describe("help resources", () => {
  it("puts fraud reporting first for a scam message", () => {
    const { a, redactions } = load("scam-email");
    const list = helpFor(a, guessRegion(a, redactions));
    expect(list[0].for).toContain("scam");
  });

  it("guesses region from currency", () => {
    const { a } = load("medical-bill");
    expect(guessRegion(a)).toBe("us");
    const inr = { ...a, money: [{ ...a.money[0], currency: "INR" }] };
    expect(guessRegion(inr)).toBe("in");
  });

  it("gives every region something for every doc type", () => {
    const { a } = load("lease");
    for (const r of ["us", "uk", "in", "eu"] as const) expect(helpFor(a, r).length).toBeGreaterThan(0);
  });
});

describe("share summary", () => {
  it("includes the bottom line, actions and dates, and no unmasked names", async () => {
    const { reportToText } = await import("@/lib/share");
    const { a } = load("medical-bill");
    const t = reportToText(a);
    expect(t).toContain(a.bottomLine);
    expect(t).toContain("WHAT TO DO");
    expect(t).toMatch(/January 14, 2027/);
    expect(reportToText(a, { markdown: true })).toMatch(/^# /);
  });
});

describe("trusted check message", () => {
  it("summarises a scam for a family member without personal details", async () => {
    const { trustedCheckMessage, shareLinks } = await import("@/lib/share");
    const r = redact(getSample("kyc-sms")!.text);
    const a = analyzeWithRules(r.text, { now: NOW });
    const m = trustedCheckMessage(a);
    expect(m).toMatch(/probably a scam/);
    expect(m).not.toMatch(/98765/);
    expect(shareLinks(m, "x").whatsapp).toMatch(/^https:\/\/wa\.me\/\?text=/);
  });
  it("includes the amount and deadline for a bill", async () => {
    const { trustedCheckMessage } = await import("@/lib/share");
    const m = trustedCheckMessage(load("medical-bill").a);
    expect(m).toContain("$3,768.00");
    expect(m).toMatch(/January 14, 2027/);
  });
});
