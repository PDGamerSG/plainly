import { describe, expect, it } from "vitest";
import { analyzeWithRules, redact } from "..";
import { MATCH_SAMPLE } from "@/lib/compare-samples";
import { matchBillToEob } from "@/lib/billmatch";

const prep = (t: string) => {
  const r = redact(t);
  return { text: r.text, a: analyzeWithRules(r.text, { now: new Date("2026-12-09T12:00:00Z") }) };
};

describe("bill vs EOB", () => {
  const bill = prep(MATCH_SAMPLE.bill.text);
  const eob = prep(MATCH_SAMPLE.eob.text);
  const m = matchBillToEob(bill.a, bill.text, eob.a, eob.text);

  it("finds the overbilling", () => {
    expect(m.billDue).toBe(1180);
    expect(m.eobOwe).toBe(144);
    expect(m.verdict).toBe("overbilled");
    expect(m.difference).toBe(1036);
    expect(m.inNetwork).toBe(true);
    expect(m.missingInsurancePayment).toBe(true);
  });

  it("matches line items by name", () => {
    const injection = m.lines.find((l) => /injection/i.test(l.label));
    expect(injection).toMatchObject({ billed: 510, youOwe: 60 });
    expect(m.lines.filter((l) => l.youOwe !== undefined)).toHaveLength(3);
  });
});
