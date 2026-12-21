import { describe, expect, it } from "vitest";
import { analyzeWithRules, redact } from "@/lib/analysis";
import { callConfirmation } from "@/lib/letters";
import { SAMPLES } from "@/lib/samples";
import { sheetContent } from "@/lib/sheet";
import { buildIcs } from "@/lib/ics";
import { understandingQuestions } from "@/lib/understanding";

const report = (id: string) => analyzeWithRules(redact(SAMPLES.find((s) => s.id === id)!.text).text, { now: new Date("2026-12-22T12:00:00") });

describe("one-page sheet", () => {
  it("keeps the amount, date, three steps and a line to say", () => {
    const s = sheetContent(report("medical-bill"), "2026-12-22");
    expect(s.due?.amount).toBe(3768);
    expect(s.deadline?.date).toBe("2027-01-14");
    expect(s.steps.length).toBeGreaterThan(0);
    expect(s.steps.length).toBeLessThanOrEqual(3);
    expect(s.say).toBeTruthy();
  });

  it("shows no amount, date or call line for a scam", () => {
    const s = sheetContent(report("kyc-sms"), "2026-12-22");
    expect(s).toMatchObject({ scam: true, due: undefined, deadline: undefined, say: undefined });
  });
});

describe("call confirmation", () => {
  const a = report("medical-bill");

  it("repeats only what was noted", () => {
    const { subject, body } = callConfirmation(a, { date: "2026-12-22", who: "Dana", reference: "R-118", notes: "- Hold for 30 days\nCT scan under review" });
    expect(subject).toContain("R-118");
    expect(body).toContain("I spoke with Dana");
    expect(body).toContain("- Hold for 30 days\n- CT scan under review");
  });

  it("leaves out details that were not noted", () => {
    const { subject, body } = callConfirmation(a, { date: "2026-12-22", who: "", reference: " ", notes: "" });
    expect(`${subject}${body}`).not.toMatch(/spoke with|reference/);
    expect(body).toContain("- [what was agreed]");
  });
});

describe("understanding check", () => {
  it("asks only what the report can answer, for every sample", () => {
    for (const s of SAMPLES) {
      for (const lang of ["en", "hi"] as const) {
        for (const q of understandingQuestions(report(s.id), "2026-12-22", lang)) {
          expect(q.options, `${s.id} ${q.id}`).toContain(q.answer);
          expect(q.options.length, `${s.id} ${q.id}`).toBeGreaterThan(1);
          expect(new Set(q.options).size).toBe(q.options.length);
        }
      }
    }
  });

  it("asks one thing about a scam and never offers to pay", () => {
    const qs = understandingQuestions(report("kyc-sms"), "2026-12-22");
    expect(qs.map((q) => q.id)).toEqual(["scam"]);
  });
});

describe("calendar reminders", () => {
  const event = (date: string) => buildIcs([{ docTitle: "x", deadline: { id: "a", date, label: "Pay", severity: "high", evidence: { quote: "" } } }], new Date("2026-12-22T10:00:00Z"));
  it("never sets a reminder in the past", () => {
    expect(event("2027-01-14")).toContain("TRIGGER:-P5D");
    expect(event("2026-12-23")).toContain("TRIGGER:PT9H");
  });
});
