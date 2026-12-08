import { describe, expect, it } from "vitest";
import { analyzeWithRules, redact } from "..";
import { getSample } from "@/lib/samples";
import { buildMathChecks } from "@/lib/mathchecks";
import { suggestedLetters, templateLetter } from "@/lib/letters";
import { retrieve } from "@/lib/ask";
import { buildIcs } from "@/lib/ics";

const NOW = new Date("2026-12-09T12:00:00Z");
const load = (id: string) => {
  const r = redact(getSample(id)!.text);
  return { text: r.text, a: analyzeWithRules(r.text, { now: NOW }) };
};

describe("math checks", () => {
  it("medical bill: items add up and duplicate savings computed", () => {
    const checks = buildMathChecks(load("medical-bill").a, "2026-12-09");
    expect(checks.find((c) => c.id === "line-items")!.status).toBe("ok");
    expect(checks.find((c) => c.id === "without-duplicate")!.result).toContain("$1,458.00");
    expect(checks.find((c) => c.id === "days-left")!.result).toMatch(/^36 days/);
  });

  it("lease: rent increase projected", () => {
    const c = buildMathChecks(load("lease").a, "2026-12-09").find((x) => x.id === "increase")!;
    expect(c.result).toContain("$1,749.00");
  });
});

describe("letters", () => {
  it("suggests dispute first for duplicate charges and report for scams", () => {
    expect(suggestedLetters(load("medical-bill").a)[0]).toBe("dispute_charge");
    expect(suggestedLetters(load("scam-email").a)).toEqual(["report_scam"]);
  });

  it("fills templates from the analysis", () => {
    const l = templateLetter("payment_plan", load("medical-bill").a, { yourName: "Alex" });
    expect(l.body).toContain("$3,768.00");
    expect(l.body).toContain("Alex");
  });
});

describe("offline ask", () => {
  it("returns matching sentences", () => {
    const q = retrieve(load("lease").text, "What is the early termination fee?");
    expect(q[0]).toMatch(/early termination fee/i);
  });
});

describe("ics", () => {
  it("builds all-day events with alarms", () => {
    const { a } = load("tax-notice");
    const ics = buildIcs(a.deadlines.map((d) => ({ deadline: d, docTitle: a.title })), NOW);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("DTSTART;VALUE=DATE:20270115");
    expect(ics.match(/BEGIN:VEVENT/g)?.length).toBe(a.deadlines.length);
    expect(ics).toContain("TRIGGER:-P5D");
  });
});
