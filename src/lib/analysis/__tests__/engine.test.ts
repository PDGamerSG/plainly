import { describe, expect, it } from "vitest";
import { analyzeWithRules, redact } from "..";
import { findDates, findMoney, findRelativeDeadlines, classify } from "../extract";
import { luhnValid } from "../redact";
import { getSample } from "@/lib/samples";

const NOW = new Date("2026-12-09T12:00:00Z");

function run(id: string) {
  const s = getSample(id)!;
  const r = redact(s.text);
  return { r, a: analyzeWithRules(r.text, { now: NOW, redactionCount: r.redactions.length }) };
}

describe("redaction", () => {
  it("masks contact details, cards and IDs but keeps amounts and dates", () => {
    const input =
      "Dear John Smith, call (555) 201-7788 or email john.smith@example.com. Card 4111 1111 1111 1111. SSN 123-45-6789. Account number: ACC-99812345. Amount $1,250.00 due 03/14/2027.";
    const { text, redactions } = redact(input);
    expect(text).not.toContain("John Smith");
    expect(text).not.toContain("201-7788");
    expect(text).toContain("[email]@example.com");
    expect(text).toContain("[CARD ••••1111]");
    expect(text).toContain("[SSN]");
    expect(text).toContain("[ID ••45]");
    expect(text).toContain("$1,250.00");
    expect(text).toContain("03/14/2027");
    expect(redactions.length).toBeGreaterThanOrEqual(6);
  });

  it("does not mask numbers that fail the Luhn check", () => {
    expect(luhnValid("4111111111111111")).toBe(true);
    expect(luhnValid("4111111111111112")).toBe(false);
    expect(redact("Order 1234 5678 9012 3456").text).toContain("1234 5678 9012 3456");
  });

  it("leaves generic greetings alone", () => {
    expect(redact("Dear Customer, hello").text).toBe("Dear Customer, hello");
  });

  it("masks Indian Aadhaar and PAN formats", () => {
    const { text } = redact("Aadhaar 2345 6789 0124 and PAN ABCPE1234F");
    expect(text).toContain("[AADHAAR ••••0124]");
    expect(text).toContain("[PAN]");
  });
});

describe("extraction", () => {
  it("parses common date formats", () => {
    const iso = findDates("Due March 14, 2027. Also 2027-04-01, 15/05/2027 and 06/07/2027.", NOW).map((d) => d.iso);
    expect(iso).toEqual(["2027-03-14", "2027-04-01", "2027-05-15", "2027-06-07"]);
  });

  it("infers the next year for dates without one", () => {
    const [d] = findDates("Pay by January 10.", NOW);
    expect(d.iso).toBe("2027-01-10");
    expect(d.hasYear).toBe(false);
  });

  it("parses money in several currencies and signs", () => {
    const m = findMoney("Total $1,840.00, credit -$200.50, fee ₹1,20,000 and €45 and 12.00 USD");
    expect(m.map((x) => [x.amount, x.currency, x.negative])).toEqual([
      [1840, "USD", false],
      [200.5, "USD", true],
      [120000, "INR", false],
      [45, "EUR", false],
      [12, "USD", false],
    ]);
  });

  it("finds relative deadlines", () => {
    const r = findRelativeDeadlines("You must respond within 30 days and appeal in ten (10) days.");
    expect(r.map((x) => x.days)).toEqual([30, 10]);
  });

  it("classifies document types", () => {
    expect(classify(getSample("lease")!.text)).toBe("lease");
    expect(classify(getSample("credit-offer")!.text)).toBe("loan_credit");
    expect(classify(getSample("medical-bill")!.text)).toBe("medical_bill");
  });
});

describe("rules engine on samples", () => {
  it("medical bill: duplicate charge, amount due, deadline, collections", () => {
    const { a, r } = run("medical-bill");
    expect(r.text).not.toContain("Maria Delgado");
    expect(a.docType).toBe("medical_bill");
    expect(a.risks[0].rule).toBe("duplicate_charge");
    expect(a.risks.map((x) => x.rule)).toEqual(expect.arrayContaining(["collections", "out_of_network", "late_fee"]));
    expect(a.facts.find((f) => f.label === "Amount due")?.value).toBe("$3,768.00");
    expect(a.deadlines.some((d) => d.date === "2027-01-14" && d.label === "Payment due")).toBe(true);
    expect(a.bottomLine).toMatch(/itemized/i);
    expect(a.scam.verdict).toBe("likely_safe");
  });

  it("lease: auto-renewal, termination fee, arbitration, rent increase", () => {
    const { a } = run("lease");
    const rules = a.risks.map((x) => x.rule);
    expect(rules).toEqual(
      expect.arrayContaining(["auto_renewal", "early_termination", "arbitration", "rent_increase", "non_refundable", "liability_waiver"]),
    );
    expect(a.deadlines.some((d) => d.date === "2028-01-31")).toBe(true);
    // 60 days' notice before the January 31, 2028 term end
    expect(a.deadlines.some((d) => d.date === "2027-12-02" && d.label.startsWith("Last day to give notice"))).toBe(true);
  });

  it("credit offer: rate change, arbitration, APR captured", () => {
    const { a } = run("credit-offer");
    const rules = a.risks.map((x) => x.rule);
    expect(rules).toEqual(expect.arrayContaining(["rate_change", "arbitration", "late_fee"]));
    expect(a.money.some((m) => m.currency === "%" && m.amount === 29.99)).toBe(true);
  });

  it("scam email: flagged as likely scam with strong signals", () => {
    const { a } = run("scam-email");
    expect(a.scam.verdict).toBe("likely_scam");
    const ids = a.scam.signals.map((s) => s.id);
    expect(ids).toEqual(expect.arrayContaining(["credentials", "unusual_payment", "urgency", "short_link", "lookalike_sender"]));
    expect(a.actions[0].text).toMatch(/do not click/i);
  });

  it("tax notice: respond window computed from notice date", () => {
    const { a } = run("tax-notice");
    expect(a.facts.find((f) => f.label === "Dated")?.value).toBe("December 1, 2026");
    expect(a.deadlines.some((d) => d.date === "2026-12-31")).toBe(true);
    expect(a.deadlines.some((d) => d.date === "2027-01-15")).toBe(true);
    expect(a.risks.map((x) => x.rule)).toEqual(expect.arrayContaining(["response_required", "collections"]));
    expect(a.scam.verdict).toBe("likely_safe");
  });

  it("every finding quotes text that exists in the redacted document", () => {
    for (const id of ["medical-bill", "lease", "credit-offer", "scam-email", "tax-notice"]) {
      const { a, r } = run(id);
      const all = [...a.risks, ...a.deadlines, ...a.money, ...a.scam.signals];
      for (const f of all) {
        const q = f.evidence.quote.replace(/…$/, "");
        expect(r.text.includes(q)).toBe(true);
        if (f.evidence.start !== undefined) expect(r.text.slice(f.evidence.start, f.evidence.start + q.length)).toBe(q);
      }
    }
  });
});
