import { describe, expect, it } from "vitest";
import { analyzeWithRules, redact } from "..";
import { COMPARE_SAMPLE } from "@/lib/compare-samples";
import { compareDocuments, compareHeadline, diffWords } from "@/lib/compare";

const NOW = new Date("2026-12-09T12:00:00Z");
const prep = (t: string) => {
  const r = redact(t);
  return { text: r.text, a: analyzeWithRules(r.text, { now: NOW }) };
};

describe("compare", () => {
  const b = prep(COMPARE_SAMPLE.before.text);
  const a = prep(COMPARE_SAMPLE.after.text);
  const c = compareDocuments(b.text, a.text, b.a, a.a);

  it("pairs changed clauses and pulls out number changes", () => {
    const rent = c.changed.find((x) => x.after.text.includes("Monthly rent"));
    expect(rent).toBeDefined();
    expect(rent!.numbers[0]).toEqual({ before: "$1,650.00", after: "$1,795.00" });
    expect(rent!.worse).toBe(true);
  });

  it("treats a longer notice period as worse", () => {
    const renewal = c.changed.find((x) => x.after.text.includes("written notice"));
    expect(renewal!.worse).toBe(true);
  });

  it("finds the new clause and keeps unchanged ones out", () => {
    expect(c.added.some((s) => s.text.includes("UTILITIES"))).toBe(true);
    expect(c.changed.some((x) => x.after.text.includes("DISPUTES"))).toBe(false);
    expect(c.unchanged).toBeGreaterThan(3);
  });

  it("summarizes in one line", () => {
    expect(compareHeadline(c)).toMatch(/clauses changed.*worse for you/);
  });

  it("diffs words", () => {
    const t = diffWords("rent is $100 monthly", "rent is $120 monthly");
    expect(t.filter((x) => x.op !== "same").map((x) => x.text)).toEqual(["$100", "$120"]);
  });

  it("identical documents have no changes", () => {
    const same = compareDocuments(b.text, b.text, b.a, b.a);
    expect(same.changed.length + same.added.length + same.removed.length).toBe(0);
    expect(compareHeadline(same)).toBe("No differences in wording found.");
  });
});
