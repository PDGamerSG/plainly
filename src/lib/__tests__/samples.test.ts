import { describe, expect, it } from "vitest";
import { analyzeWithRules, redact } from "@/lib/analysis";
import { nextDeadline } from "@/lib/analysis/headline";
import { SAMPLES, sampleText } from "@/lib/samples";

describe("samples stay current", () => {
  it.each(["2026-12-22", "2027-02-15", "2027-09-01"])("no sample opens with a date that has passed on %s", (today) => {
    for (const s of SAMPLES) {
      const a = analyzeWithRules(redact(sampleText(s, today)).text, { now: new Date(`${today}T12:00:00`) });
      expect(a.bottomLine, s.id).not.toMatch(/has passed|expired/);
      if (a.deadlines.length) expect(nextDeadline(a, today), s.id).toBeDefined();
    }
  });

  it("leaves a sample alone while its dates are ahead", () => {
    const s = SAMPLES[0];
    expect(sampleText(s, "2026-12-22")).toBe(s.text);
    expect(sampleText(s, "2027-01-20")).toContain("Please pay by January 28, 2027.");
  });
});

describe("text the rules cannot read", () => {
  const line = (t: string) => analyzeWithRules(t).bottomLine;
  it("does not reassure", () => {
    expect(line("Aviso de corte: su servicio de luz se suspenderá el viernes si no contacta con la oficina para el pago de su cuenta.")).toMatch(/not in English/);
    expect(line("आपकी बिजली की आपूर्ति बंद की जा रही है। कृपया कार्यालय से संपर्क करें।")).not.toMatch(/Nothing alarming/);
    expect(line("xq zvv prk lmn wrt qpl ghj kkd sdf xcv bnm rty wqe")).toMatch(/not enough readable text/);
    expect(line("Hi Sam, the meeting is moved to the big room. See you there.")).not.toMatch(/readable|English/);
  });
});
