import { describe, expect, it } from "vitest";
import { addMonths, paymentFor, planPayments } from "@/lib/payplan";

describe("payment plans", () => {
  it("splits an interest-free balance evenly", () => {
    const p = planPayments({ balance: 1200, apr: 0, months: 6, start: "2027-01-15" });
    expect(p.monthly).toBe(200);
    expect(p.months).toBe(6);
    expect(p.totalInterest).toBe(0);
    expect(p.payoffDate).toBe("2027-06-15");
  });

  it("matches the standard amortisation payment", () => {
    // $5,000 at 24% over 24 months is about $264.36 a month.
    expect(paymentFor(5000, 24, 24)).toBeCloseTo(264.36, 1);
    const p = planPayments({ balance: 5000, apr: 24, months: 24, start: "2027-01-01" });
    expect(p.months).toBe(24);
    expect(p.totalInterest).toBeGreaterThan(1300);
    expect(p.totalInterest).toBeLessThan(1350);
  });

  it("explains when the payment never covers the interest", () => {
    const p = planPayments({ balance: 10000, apr: 29.99, monthly: 200, start: "2027-01-01" });
    expect(p.ok).toBe(false);
    expect(p.problem).toMatch(/does not cover/);
  });

  it("counts months from a fixed payment, last payment smaller", () => {
    const p = planPayments({ balance: 3768, apr: 0, monthly: 500, start: "2027-01-14" });
    expect(p.months).toBe(8);
    expect(p.totalPaid).toBe(3768);
    expect(p.balances.at(-1)).toBe(0);
  });

  it("keeps month-end dates valid", () => {
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
  });
});

describe("poverty guidelines", () => {
  it("matches the 2026 HHS figures", async () => {
    const { povertyGuideline, percentOfPoverty, assistanceTier } = await import("@/lib/fpl");
    expect(povertyGuideline(1)).toBe(15_960);
    expect(povertyGuideline(4)).toBe(33_000);
    expect(povertyGuideline(8)).toBe(55_720);
    expect(percentOfPoverty(43_280, 2)).toBe(200);
    expect(assistanceTier(200)).toBe("free_likely");
    expect(assistanceTier(350)).toBe("discount_likely");
    expect(assistanceTier(401)).toBe("ask_anyway");
  });
});
