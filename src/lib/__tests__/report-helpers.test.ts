import { describe, expect, it } from "vitest";
import { analyzeWithRules, redact } from "@/lib/analysis";
import { AnalyzeRequestSchema } from "@/lib/analysis/request";
import { answerFromReport, MAX_PASSAGE, MAX_QUESTION, explainQuestion } from "@/lib/ask";
import { highlightRanges, overlaps } from "@/lib/highlight";
import { buildIcs } from "@/lib/ics";
import { SAMPLES, getSample } from "@/lib/samples";
import { starterQuestions } from "@/lib/starters";

const NOW = new Date("2026-12-09T12:00:00Z");
const analyze = (text: string) => analyzeWithRules(redact(text).text, { now: NOW });

describe("explain this", () => {
  it("fits the longest passage in one question, in both languages", () => {
    for (const lang of ["en", "hi"] as const) expect(explainQuestion("x".repeat(MAX_PASSAGE), lang).length).toBeLessThanOrEqual(MAX_QUESTION);
  });
});

describe("starter questions", () => {
  it("names the charge that is really listed twice", () => {
    const a = analyze(getSample("medical-bill")!.text);
    const dup = a.risks.find((r) => r.rule === "duplicate_charge")!;
    const label = a.money.find((m) => m.evidence.start === dup.evidence.start)!.label;
    expect(starterQuestions(a, "en")[0]).toBe(`Why is “${label}” listed twice?`);
    expect(starterQuestions(a, "hi")[0]).toContain(label);
    // The name comes from the amounts, so a translated explanation does not matter.
    expect(starterQuestions({ ...a, risks: a.risks.map((r) => ({ ...r, explanation: "अनुवाद" })) }, "hi")[0]).toContain(label);
  });

  it("does not mention a duplicate when there is none", () => {
    const a = analyze("CITY HOSPITAL\nPatient statement\nOffice visit $120.00\nBlood test $45.00\nTotal amount due: $165.00\nPayment due January 14, 2027");
    const q = [...starterQuestions(a, "en"), ...starterQuestions(a, "hi")].join(" ");
    expect(q).not.toMatch(/twice|CT|दो बार/);
  });

  it("gives two to four different questions for every sample", () => {
    for (const s of SAMPLES) {
      const q = starterQuestions(analyze(s.text), "en");
      expect(q.length).toBeGreaterThanOrEqual(2);
      expect(q.length).toBeLessThanOrEqual(4);
      expect(new Set(q).size).toBe(q.length);
    }
  });
});

describe("document highlights", () => {
  const a = analyze(getSample("medical-bill")!.text);
  it("marks the amount being looked at even when it is not a total due", () => {
    const base = highlightRanges(a, null);
    const charge = a.money.find((m) => m.kind !== "due" && !base.some((r) => overlaps(m.evidence, r)))!;
    expect(charge).toBeDefined();
    const shown = highlightRanges(a, charge.evidence);
    expect(shown).toHaveLength(base.length + 1);
    expect(shown.some((r) => overlaps(charge.evidence, r))).toBe(true);
  });
  it("marks something for every amount, in order and without overlaps", () => {
    for (const m of a.money) {
      const r = highlightRanges(a, m.evidence);
      expect(r.some((x) => overlaps(m.evidence, x))).toBe(true);
      for (let i = 1; i < r.length; i++) expect(r[i].start).toBeGreaterThanOrEqual(r[i - 1].end);
    }
  });
});

describe("dates from the browser", () => {
  const today = (d: string) => AnalyzeRequestSchema.safeParse({ text: "A letter long enough to analyze.", today: d }).success;
  it("accepts real dates only", () => {
    expect(today("2026-12-22")).toBe(true);
    expect(today("2028-02-29")).toBe(true);
    for (const d of ["2026-99-99", "2026-02-29", "2026-04-31", "2026-13-01", "22-12-2026", ""]) expect(today(d)).toBe(false);
  });
});

describe("calendar files", () => {
  it("escapes semicolons, commas and backslashes", () => {
    const ics = buildIcs([{ docTitle: "Rent; water, power", deadline: { id: "d1", date: "2027-01-14", label: "Pay", severity: "high", evidence: { quote: "a\\b; c" } } }], NOW);
    expect(ics).toContain("SUMMARY:Pay: Rent\\; water\\, power");
    expect(ics).toContain('a\\\\b\\; c');
  });
});

describe("answers without an AI", () => {
  const a = analyzeWithRules(getSample("medical-bill")!.text, { now: new Date("2026-12-22T12:00:00") });
  it("says how much and by when, with the line it came from", () => {
    expect(answerFromReport(a, "How much do I owe?", "2026-12-22")).toMatchObject({ answer: "It asks you to pay $3,768.00." });
    expect(answerFromReport(a, "When do I have to pay?", "2026-12-22")?.answer).toBe("The next date is January 14, 2027: payment due.");
    expect(answerFromReport(a, "Who did the CT scan?", "2026-12-22")).toBeNull();
  });
});
