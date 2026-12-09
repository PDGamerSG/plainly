import { describe, expect, it } from "vitest";
import { analyzeWithRules, redact } from "..";
import { getSample } from "@/lib/samples";
import { callScript } from "@/lib/call-script";

const a = (id: string) => analyzeWithRules(redact(getSample(id)!.text).text, { now: new Date("2026-12-09T12:00:00Z") });

describe("call script", () => {
  it("raises the duplicate charge and asks for a hold and payment plan on the hospital bill", () => {
    const s = callScript(a("medical-bill"));
    expect(s[0].kind).toBe("open");
    expect(s.some((x) => /more than once/.test(x.text))).toBe(true);
    expect(s.some((x) => /payment plan/.test(x.text) && x.text.includes("$3,768.00"))).toBe(true);
    expect(s.at(-1)!.kind).toBe("close");
  });
  it("only verifies the sender for a scam", () => {
    const s = callScript(a("kyc-sms"));
    expect(s.map((x) => x.kind)).toEqual(["open", "point", "close"]);
  });
  it("has a Hindi version", () => {
    expect(callScript(a("medical-bill"), "hi")[0].text).toMatch(/नमस्ते/);
  });
});
