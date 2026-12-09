import { describe, expect, it } from "vitest";
import { analyzeWithRules, redact } from "..";
import { SCAMS } from "@/lib/scam-library";

describe("scam library examples", () => {
  it.each(SCAMS.map((s) => [s.id, s.example]))("%s is flagged", (_id, example) => {
    const a = analyzeWithRules(redact(example).text);
    expect(a.scam.verdict).not.toBe("likely_safe");
  });
  it("has Hindi for every entry", () => {
    for (const s of SCAMS) {
      expect(s.title.hi && s.how.hi && s.act.hi).toBeTruthy();
      expect(s.signs.hi).toHaveLength(s.signs.en.length);
    }
  });
});

describe("brand impersonation in links", () => {
  const scan = (t: string) => analyzeWithRules(redact(t).text).scam.signals.map((s) => s.id);
  it("flags a brand inside someone else's domain", () => {
    expect(scan("Track it at https://usps-redelivery-help.com/track now")).toContain("lookalike_link");
  });
  it("does not flag the brand's own domain", () => {
    expect(scan("Track it at https://tools.usps.com/go/TrackConfirmAction")).not.toContain("lookalike_link");
    expect(scan("Log in at https://www.onlinesbi.sbi to see your statement")).not.toContain("lookalike_link");
  });
});
