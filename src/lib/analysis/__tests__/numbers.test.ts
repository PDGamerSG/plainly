import { describe, expect, it } from "vitest";
import { allowedNumbers, asciiDigits, unsupportedNumbers } from "@/lib/llm/numbers";

describe("number guard", () => {
  const allowed = allowedNumbers(["Statement date: December 2, 2026. Amount due: $3,768.00. Pay by January 14, 2027.", "2027-01-14"]);
  it("accepts numbers from the document in any format", () => {
    expect(unsupportedNumbers("आपको $3,768 का भुगतान 14 जनवरी 2027 तक करना है।", allowed)).toEqual([]);
    expect(unsupportedNumbers("Pay 3768.00 by 2027-01-14", allowed)).toEqual([]);
  });
  it("catches wrong years, days and amounts", () => {
    expect(unsupportedNumbers("यह बिल 14 जनवरी 2007 को देय है", allowed)).toEqual(["2007"]);
    expect(unsupportedNumbers("बयान 24 दिसंबर 2026 का है", allowed)).toEqual(["24"]);
    expect(unsupportedNumbers("You owe $3,786.00", allowed)).toEqual(["3786"]);
  });
  it("reads Indian-script digits", () => {
    expect(asciiDigits("२०२७ ৩৭৬৮ ௧௪")).toBe("2027 3768 14");
    expect(unsupportedNumbers("१४ जनवरी २००७", allowed)).toEqual(["2007"]);
  });
});

describe("enhanceWithAi number guard", () => {
  it("swaps in rules text, translated, when the model invents a date", async () => {
    const { analyzeWithRules, redact } = await import("@/lib/analysis");
    const { getSample } = await import("@/lib/samples");
    const { enhanceWithAi } = await import("@/lib/llm/enhance");
    const text = redact(getSample("medical-bill")!.text).text;
    const rules = analyzeWithRules(text, { now: new Date("2026-12-09T12:00:00Z") });
    const provider = {
      name: "sarvam" as const,
      model: "test",
      json: async () =>
        ({
          docType: "medical_bill",
          title: "अस्पताल का बिल",
          summary: "यह बिल 14 जनवरी 2007 को देय है।",
          bottomLine: "अभी भुगतान न करें, पहले विस्तृत बिल माँगें।",
          actions: [{ text: "विस्तृत बिल माँगें।", priority: "high", dueDate: null }],
          questions: ["क्या 99 दिन का समय है?", "क्या बीमा ने भुगतान किया?"],
          additionalRisks: [],
          riskRewrites: [],
          deadlineLabels: [],
          scamConcern: null,
        }) as never,
    };
    const out = await enhanceWithAi(provider, text, rules, { language: "hi", readingLevel: "simple", translate: async (s) => `[hi] ${s}` });
    expect(out.summary).toBe(`[hi] ${rules.summary}`);
    expect(out.bottomLine).toBe("अभी भुगतान न करें, पहले विस्तृत बिल माँगें।");
    expect(out.questions).toEqual(["क्या बीमा ने भुगतान किया?"]);
  });
});
