import { describe, expect, it } from "vitest";
import { analyzeWithRules, redact } from "@/lib/analysis";
import { getSample } from "@/lib/samples";
import { summarizeDoc } from "@/lib/doc-progress";

const analyze = (id: string) => {
  const r = redact(getSample(id)!.text);
  return analyzeWithRules(r.text, { redactionCount: r.redactions.length, now: new Date("2026-12-10T12:00:00Z") });
};

describe("summarizeDoc", () => {
  const bill = analyze("medical-bill");

  it("reads the amount due and the next date", () => {
    const s = summarizeDoc(bill, undefined, "2026-12-10");
    expect(s.due?.amount).toBe(3768);
    expect(s.next?.date).toBe("2027-01-14");
    expect(s.finished).toBe(false);
  });

  it("marks a document overdue once an important date has passed", () => {
    const s = summarizeDoc(bill, undefined, "2027-01-20");
    expect(s.progress).toBe("overdue");
    expect(s.missed?.days).toBe(6);
  });

  it("lets the person's own status win, and treats paid as finished", () => {
    expect(summarizeDoc(bill, "paid", "2027-01-20")).toMatchObject({ progress: "paid", finished: true });
    expect(summarizeDoc(bill, "disputed", "2027-01-20")).toMatchObject({ progress: "disputed", finished: false });
  });

  it("puts likely scams first and asks nothing more of them", () => {
    expect(summarizeDoc(analyze("kyc-sms"), undefined, "2026-12-10")).toMatchObject({ progress: "scam", finished: true });
  });
});
