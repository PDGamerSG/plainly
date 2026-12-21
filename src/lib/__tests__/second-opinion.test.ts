import { describe, expect, it } from "vitest";
import { analyzeWithRules } from "@/lib/analysis";
import { enhanceWithAi, secondOpinion } from "@/lib/llm/enhance";
import type { LlmProvider } from "@/lib/llm/provider";

const text = "Hello, this is your new neighbour's cousin. I saved a parcel for you, please send the handling fee to my wallet first.";
const none = { score: 5, verdict: "likely_safe" as const, signals: [] };
const some = { score: 30, verdict: "be_careful" as const, signals: [] };
const quote = "send the handling fee to my wallet first";

describe("the AI's second opinion on scams", () => {
  it("raises the verdict by one step and quotes the message", () => {
    const out = secondOpinion(text, none, { reason: "Asks for a fee before a delivery", quote });
    expect(out.verdict).toBe("be_careful");
    expect(out.score).toBe(25);
    expect(text.slice(out.signals[0].evidence.start, out.signals[0].evidence.end)).toBe(quote);
    expect(secondOpinion(text, some, { reason: "Asks for a fee", quote }).verdict).toBe("likely_scam");
  });

  it("is ignored without an exact quote, and never lowers a verdict", () => {
    expect(secondOpinion(text, none, { reason: "Feels wrong", quote: "send the fee to my wallet" })).toBe(none);
    expect(secondOpinion(text, some, null)).toBe(some);
    const sure = { score: 80, verdict: "likely_scam" as const, signals: [] };
    expect(secondOpinion(text, sure, { reason: "Asks for a fee", quote })).toBe(sure);
  });

  it("does not let an invented number into the reason", async () => {
    const provider = {
      name: "fake",
      model: "fake",
      json: async () => ({ docType: "other", title: "Message", summary: "A message.", bottomLine: "Check first.", actions: [], questions: [], additionalRisks: [], riskRewrites: [], deadlineLabels: [], scamConcern: { reason: "Asks for $912 up front", quote } }),
    } as unknown as LlmProvider;
    const out = await enhanceWithAi(provider, text, { ...analyzeWithRules(text), scam: none }, { language: "en", readingLevel: "standard" });
    expect(out.scam.verdict).toBe("be_careful");
    expect(out.scam.signals[0].title).not.toContain("912");
  });
});
