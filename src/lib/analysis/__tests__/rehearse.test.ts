import { describe, expect, it } from "vitest";
import { analyzeWithRules, redact } from "@/lib/analysis";
import { SAMPLES } from "@/lib/samples";
import { buildScenario, chargeName, givesIn, newCall, respond, scoreCall } from "@/lib/rehearse";

const now = new Date("2026-12-10T12:00:00");
const analyze = (id: string) => analyzeWithRules(redact(SAMPLES.find((s) => s.id === id)!.text).text, { now });

describe("rehearsing a call", () => {
  it("builds the call from the document", () => {
    const s = buildScenario(analyze("medical-bill"));
    expect(s.kind).toBe("call");
    expect(s.role.en).toBe("Billing office");
    expect(s.goals.map((g) => g.id)).toEqual(["about", "duplicate", "itemized", "hold", "help", "writing", "record"]);
    expect(s.goals.find((g) => g.id === "duplicate")!.example.en).toContain("CT scan");
  });

  it("every goal is met by its own example, in both languages, for every sample", () => {
    for (const sample of SAMPLES) {
      for (const g of buildScenario(analyze(sample.id)).goals) {
        expect(g.said.test(g.example.en), `${sample.id} ${g.id} en`).toBe(true);
        expect(g.said.test(g.example.hi), `${sample.id} ${g.id} hi`).toBe(true);
        expect(givesIn(g.example.en), `${sample.id} ${g.id} gives in`).toBe(false);
        expect(givesIn(g.example.hi), `${sample.id} ${g.id} gives in (hi)`).toBe(false);
      }
    }
  });

  it("reaches 100 when each example is said, and pushes back once on the way", () => {
    const a = analyze("medical-bill");
    const s = buildScenario(a);
    let state = newCall();
    const replies: string[] = [];
    s.goals.forEach((g, i) => {
      const r = respond(a, s, state, g.example.en, i, "en");
      state = r.state;
      replies.push(r.reply);
    });
    expect(scoreCall(s, state).score).toBe(100);
    expect(replies.filter((r) => r.includes("card details"))).toHaveLength(1);
    expect(replies.join(" ")).toContain("$3,768.00");
  });

  it("halves the score for agreeing to pay on the spot, but not for refusing to", () => {
    expect(givesIn("Okay, I'll pay it now, take my card")).toBe(true);
    expect(givesIn("The code is 482913")).toBe(true);
    expect(givesIn("I will not pay today until you check this")).toBe(false);
    expect(givesIn("I'm not going to read out my card number")).toBe(false);
    const a = analyze("medical-bill");
    const s = buildScenario(a);
    const r = respond(a, s, newCall(), "Fine, I'll pay it now.", 0, "en");
    expect(r.state.gaveIn).toBe(true);
    expect(scoreCall(s, r.state).gaveIn).toBe(true);
  });

  it("plays the scammer for a scam message and ends when the caller hangs up", () => {
    const a = analyze("kyc-sms");
    const s = buildScenario(a);
    expect(s.kind).toBe("scam");
    const r1 = respond(a, s, newCall(), "No, I'm not sharing any code. I'll call my bank myself.", 0, "en");
    expect(r1.state.met.sort()).toEqual(["noPay", "verify"]);
    const r2 = respond(a, s, r1.state, "I'm hanging up. Goodbye.", 1, "en");
    expect(r2.state.over).toBe(true);
    expect(scoreCall(s, r2.state).score).toBe(100);
  });

  it("reads a charge name out of a bill line", () => {
    expect(chargeName("11/18/2026        CT scan, head without contrast ............... $2,310.00")).toBe("CT scan, head without contrast");
  });
});
