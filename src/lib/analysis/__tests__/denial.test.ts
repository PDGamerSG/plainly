import { describe, expect, it } from "vitest";
import { findDenialCodes } from "@/lib/denial-codes";
import { getSample } from "@/lib/samples";

describe("denial codes", () => {
  it("finds grouped codes in the EOB sample", () => {
    const codes = findDenialCodes(getSample("insurance-eob")!.text);
    expect(codes.map((c) => `${c.group}-${c.code}`)).toEqual(["CO-197", "CO-45"]);
    expect(codes[0].info.meaning).toMatch(/authorization/);
  });
  it("reads labelled codes and ignores unknown ones and lowercase words", () => {
    const codes = findDenialCodes("Adjustment code 50 applied. Also PR-2 and co 45 and PR-999.");
    expect(codes.map((c) => c.code)).toEqual([50, 2]);
  });
});

describe("contractual write-off flag", () => {
  it("flags CO codes on the EOB sample", async () => {
    const { analyzeWithRules, redact } = await import("@/lib/analysis");
    const a = analyzeWithRules(redact(getSample("insurance-eob")!.text).text);
    expect(a.risks.map((r) => r.rule)).toContain("contractual_writeoff");
  });
});
