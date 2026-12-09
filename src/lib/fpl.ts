/**
 * 2026 HHS poverty guidelines for the 48 contiguous states and DC
 * (Federal Register, 91 FR 1797, January 15, 2026). Alaska and Hawaii
 * have higher guidelines and are not covered here.
 *
 * Nonprofit US hospitals must have a financial assistance policy (IRS
 * section 501(r)). Many give free care at or below 200% of these
 * guidelines and discounts above that, but each hospital sets its own
 * limits, so results are a prompt to ask, not a promise.
 */

const BASE_2026 = 15_960;
const PER_PERSON_2026 = 5_680;

export const FPL_YEAR = 2026;

export function povertyGuideline(householdSize: number): number {
  const n = Math.max(1, Math.min(20, Math.floor(householdSize)));
  return BASE_2026 + PER_PERSON_2026 * (n - 1);
}

export function percentOfPoverty(annualIncome: number, householdSize: number): number {
  return Math.round((Math.max(0, annualIncome) / povertyGuideline(householdSize)) * 100);
}

export type AssistanceTier = "free_likely" | "discount_likely" | "ask_anyway";

export function assistanceTier(pct: number): AssistanceTier {
  if (pct <= 200) return "free_likely";
  if (pct <= 400) return "discount_likely";
  return "ask_anyway";
}
