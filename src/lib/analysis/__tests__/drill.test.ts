import { describe, expect, it } from "vitest";
import { analyzeWithRules, redact } from "@/lib/analysis";
import { DRILL, drawRound, markTells, scoreRound } from "@/lib/drill";

describe("real or scam practice", () => {
  it("every tell is an exact piece of its message", () => {
    for (const d of DRILL) for (const t of d.tells) expect(d.text.includes(t), `${d.id}: ${t}`).toBe(true);
  });

  it("the app's own scam check agrees with every answer", () => {
    for (const d of DRILL) {
      const verdict = analyzeWithRules(redact(d.text).text, { now: new Date("2026-12-22T12:00:00") }).scam.verdict;
      if (d.isScam) expect(verdict, d.id).toBe("likely_scam");
      else expect(verdict, d.id).not.toBe("likely_scam");
    }
  });

  it("draws balanced rounds without repeats and scores both kinds", () => {
    const round = drawRound(8, () => 0.4);
    expect(new Set(round.map((d) => d.id)).size).toBe(8);
    expect(round.filter((d) => d.isScam)).toHaveLength(4);
    const right = Object.fromEntries(round.map((d) => [d.id, d.isScam]));
    expect(scoreRound(round, right)).toEqual({ caught: 4, scams: 4, trusted: 4, genuine: 4 });
    const cynic = Object.fromEntries(round.map((d) => [d.id, true]));
    expect(scoreRound(round, cynic)).toEqual({ caught: 4, scams: 4, trusted: 0, genuine: 4 });
  });

  it("marking keeps the whole message", () => {
    for (const d of DRILL) expect(markTells(d.text, d.tells).map((p) => p.text).join("")).toBe(d.text);
  });
});
