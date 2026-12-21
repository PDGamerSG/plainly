import { describe, expect, it, vi } from "vitest";
import { analyzeWithRules, redact } from "@/lib/analysis";
import { getSample } from "@/lib/samples";
import { enhanceWithAi, type AiAnalysisSchema } from "@/lib/llm/enhance";
import type { z } from "zod";

vi.spyOn(console, "warn").mockImplementation(() => {});

const NOW = new Date("2026-12-09T12:00:00Z");
const text = redact(getSample("medical-bill")!.text).text;
const rules = analyzeWithRules(text, { now: NOW });
type Ai = z.infer<typeof AiAnalysisSchema>;

const run = (ai: Partial<Ai>, language = "en") =>
  enhanceWithAi(
    {
      name: "anthropic",
      model: "test",
      json: async () =>
        ({ docType: "medical_bill", title: "Hospital bill", summary: "A bill.", bottomLine: "Ask first.", actions: [], questions: [], additionalRisks: [], riskRewrites: [], deadlineLabels: [], scamConcern: null, ...ai }) as never,
    },
    text,
    rules,
    { language, readingLevel: "simple", now: NOW, translate: async (s) => `[hi] ${s}` },
  );

const deadline = rules.deadlines[0];
const risk = rules.risks[0];

describe("numbers an AI model made up", () => {
  it("falls back to the rules title", async () => {
    expect((await run({ title: "Bill for $9,999" })).title).toBe(rules.title);
    expect((await run({ title: "Bill for $9,999" }, "hi")).title).toBe(`[hi] ${rules.title}`);
    expect((await run({ title: "Hospital bill" })).title).toBe("Hospital bill");
  });

  it("keeps an action but drops a due date that is not in the document", async () => {
    const out = await run({
      actions: [
        { text: "Ask for an itemized bill.", priority: "high", dueDate: "2031-05-05" },
        { text: "Pay or set up a plan.", priority: "medium", dueDate: deadline.date },
        { text: "Keep a copy.", priority: "low", dueDate: "soon" },
      ],
    });
    expect(out.actions.map((a) => [a.text, a.dueDate])).toEqual([
      ["Ask for an itemized bill.", undefined],
      ["Pay or set up a plan.", deadline.date],
      ["Keep a copy.", undefined],
    ]);
  });

  it("drops only the bad action", async () => {
    const out = await run({
      actions: [
        { text: "Ask for an itemized bill.", priority: "high", dueDate: null },
        { text: "Send $77,777 today.", priority: "high", dueDate: null },
        { text: "Keep a copy.", priority: "low", dueDate: null },
      ],
    });
    expect(out.actions.map((a) => a.text)).toEqual(["Ask for an itemized bill.", "Keep a copy."]);
    expect(new Set(out.actions.map((a) => a.id)).size).toBe(2);
  });

  it("covers a dropped urgent step with the rules' urgent steps", async () => {
    const out = await run({
      actions: [
        { text: "Send $77,777 today.", priority: "high", dueDate: null },
        { text: "Keep a copy.", priority: "low", dueDate: null },
      ],
    });
    const urgent = rules.actions.filter((a) => a.priority === "high").map((a) => a.text);
    expect(urgent.length).toBeGreaterThan(0);
    expect(out.actions.map((a) => a.text)).toEqual([...urgent, "Keep a copy."]);
    const none = await run({ actions: [{ text: "Send $77,777 today.", priority: "high", dueDate: null }] });
    expect(none.actions.map((a) => a.text)).toEqual(rules.actions.map((a) => a.text));
  });

  it("falls back to the rules label for a deadline", async () => {
    const out = await run({ deadlineLabels: [{ id: deadline.id, label: "Pay within 555 days" }] });
    expect(out.deadlines[0].label).toBe(deadline.label);
    expect((await run({ deadlineLabels: [{ id: deadline.id, label: "Last day to pay" }] })).deadlines[0].label).toBe("Last day to pay");
  });

  it("drops bad questions and keeps the rules' questions when none are left", async () => {
    expect((await run({ questions: ["Why do I owe $4,321?", "Who can help me?"] })).questions).toEqual(["Who can help me?"]);
    expect((await run({ questions: ["Why do I owe $4,321?"] })).questions).toEqual(rules.questions);
  });

  it("replaces only the bad field of a rewritten flag, with the rules' words translated", async () => {
    const out = await run({ riskRewrites: [{ id: risk.id, title: "शुल्क ₹8,888", explanation: "अच्छी व्याख्या", suggestion: "बिल माँगें" }] }, "hi");
    const r = out.risks.find((x) => x.id === risk.id)!;
    expect(r).toMatchObject({ title: `[hi] ${risk.title}`, explanation: "अच्छी व्याख्या", suggestion: "बिल माँगें" });
  });

  it("checks every field of a flag the model added", async () => {
    // A line no rule already flagged.
    const quote = text.split("\n").map((l) => l.trim()).find((l) => {
      const at = text.indexOf(l);
      return l.length > 12 && !rules.risks.some((r) => at >= r.evidence.start! && at < r.evidence.end!);
    })!;
    const flag = { title: "Odd line", explanation: "This is unusual.", suggestion: "Ask about it.", severity: "low" as const, quote };
    const added = async (over: Partial<typeof flag>) => (await run({ additionalRisks: [{ ...flag, ...over }] })).risks.find((r) => r.rule === "ai");
    expect(await added({})).toMatchObject({ title: "Odd line", suggestion: "Ask about it." });
    expect(await added({ suggestion: "Demand $6,543 back." })).toMatchObject({ title: "Odd line", explanation: "This is unusual.", suggestion: undefined });
    const badTitle = await added({ title: "Overcharged by $6,543" });
    expect(badTitle!.title).not.toContain("6,543");
    expect(badTitle!.explanation).toBe("This is unusual.");
    expect((await added({ explanation: "You lost $6,543." }))!.explanation).not.toContain("6,543");
    expect(await added({ title: "$6,543", explanation: "$6,543" })).toBeUndefined();
  });
});
