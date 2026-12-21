import { describe, expect, it } from "vitest";
import { analyzeWithRules, redact } from "@/lib/analysis";
import { getSample } from "@/lib/samples";

describe("table columns", () => {
  it("does not say you owe money on a page that says it is not a bill", () => {
    const a = analyzeWithRules(redact(getSample("insurance-eob")!.text).text);
    expect(a.money.some((m) => m.kind === "due")).toBe(false);
    expect(a.bottomLine).toContain("not a bill");
  });

  it("reads the 'You may owe' column of an insurance statement as the amount due", () => {
    const r = redact(getSample("insurance-eob")!.text.replace(/.*NOT A BILL.*/i, ""));
    const a = analyzeWithRules(r.text, { redactionCount: r.redactions.length });
    const due = a.money.filter((m) => m.kind === "due");
    expect(due.map((m) => m.amount)).toEqual([3190]);
    // Line items above the Total row are charges, not separate amounts due.
    expect(a.money.filter((m) => m.kind === "charge").map((m) => m.amount)).toEqual(expect.arrayContaining([2850, 340]));
  });

  it("leaves tables without an amount-due column alone", () => {
    const text = `Item            Billed      Allowed     Plan paid\nMRI             $2,850.00   $1,000.00   $800.00\n`;
    const a = analyzeWithRules(text, { redactionCount: 0 });
    expect(a.money.some((m) => m.kind === "due")).toBe(false);
  });
});
