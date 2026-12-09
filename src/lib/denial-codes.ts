/**
 * Claim Adjustment Reason Codes (CARC) that appear on US Explanations of
 * Benefits and remittances, with plain-language meanings. The group prefix
 * says who carries the cost: CO (contractual obligation) is written off by
 * an in-network provider and normally should not be billed to the patient;
 * PR (patient responsibility) is the patient's share.
 */

export type GroupCode = "CO" | "PR" | "OA" | "PI";

export const GROUPS: Record<GroupCode, { label: string; meaning: string }> = {
  CO: {
    label: "Contractual obligation",
    meaning: "The provider agreed to absorb this. An in-network provider normally cannot bill you for a CO amount.",
  },
  PR: { label: "Patient responsibility", meaning: "Your insurer says this part is yours to pay." },
  OA: { label: "Other adjustment", meaning: "An adjustment that is neither the provider's nor clearly yours. Ask what it is." },
  PI: { label: "Payer-initiated reduction", meaning: "The insurer reduced the payment for its own reasons. Ask whether you can be billed for it." },
};

interface CodeInfo {
  meaning: string;
  /** What the reader can do about it. */
  tip: string;
}

export const CARC: Record<number, CodeInfo> = {
  1: { meaning: "Deductible: you pay this before your plan starts paying.", tip: "Check your plan year deductible and how much you have already met." },
  2: { meaning: "Coinsurance: your percentage share of the allowed amount.", tip: "Make sure it was calculated on the allowed amount, not the full charge." },
  3: { meaning: "Copay: the fixed amount you pay for this kind of visit.", tip: "Compare it with the copay listed in your plan documents." },
  4: { meaning: "The billing code is missing a required modifier or doesn't match it.", tip: "A coding error. Ask the provider to correct and resubmit the claim." },
  5: { meaning: "The billing code doesn't match where the service was given.", tip: "A coding error. Ask the provider to correct and resubmit the claim." },
  11: { meaning: "The diagnosis doesn't match the procedure billed.", tip: "Often a coding mistake. Ask the provider to check the diagnosis codes and resubmit." },
  16: { meaning: "The claim was missing information or had billing errors.", tip: "Not your fault. Ask the provider to fix and resubmit before you pay anything." },
  18: { meaning: "Duplicate claim: this exact service was already billed.", tip: "If you are being charged for it twice, dispute the duplicate." },
  22: { meaning: "Another insurance may need to pay first (coordination of benefits).", tip: "Tell both insurers which plan is primary, then ask for the claim to be reprocessed." },
  23: { meaning: "Adjusted because of what a previous insurer already paid.", tip: "Check the other insurer's statement to see what is really left." },
  26: { meaning: "The service was before your coverage started.", tip: "Check your coverage start date. If it is wrong, ask the insurer to correct it." },
  27: { meaning: "The service was after your coverage ended.", tip: "Check your coverage dates, and whether COBRA or new coverage applies." },
  29: { meaning: "The provider filed the claim too late.", tip: "A late filing is usually the provider's problem. Ask them not to bill you for it." },
  31: { meaning: "The insurer couldn't match you to a member.", tip: "Give the provider your exact member ID and name, and ask them to resubmit." },
  45: { meaning: "The charge is above the price your insurer agreed with this provider.", tip: "With a CO code, an in-network provider must write this off. Dispute it if it appears on your bill." },
  50: { meaning: "Denied as not medically necessary.", tip: "You can appeal. Ask your doctor for a letter explaining why the care was needed." },
  96: { meaning: "Not a covered service under the plan.", tip: "Ask which plan rule excludes it, and whether an appeal or exception is possible." },
  97: { meaning: "Bundled: payment is included in another service on the claim.", tip: "With a CO code you should not be billed separately for it." },
  109: { meaning: "Not covered by this insurer or plan; another payer may be responsible.", tip: "Ask the provider to bill the correct insurer." },
  119: { meaning: "You have reached the plan's limit for this benefit.", tip: "Check the benefit limits in your plan and whether any exception applies." },
  151: { meaning: "The insurer thinks the records don't support this many services.", tip: "Ask the provider to send supporting records and appeal." },
  167: { meaning: "The diagnosis isn't covered.", tip: "Ask the provider to confirm the diagnosis code, and appeal if it is wrong." },
  197: { meaning: "Prior authorization was required but not obtained.", tip: "Getting authorization is usually the provider's job. Ask them to request a retroactive authorization, and appeal." },
  204: { meaning: "This service isn't covered under your current benefit plan.", tip: "Ask for the plan rule in writing and whether you can appeal." },
  242: { meaning: "The provider wasn't in your plan's network.", tip: "Check whether surprise-billing protections apply, especially for emergency care." },
};

export interface FoundCode {
  raw: string;
  group?: GroupCode;
  code: number;
  info: CodeInfo;
  start: number;
  end: number;
}

const GROUPED = /\b(CO|PR|OA|PI)[- ]?(\d{1,3})\b/g;
const LABELLED = /\b(?:claim adjustment reason|reason|adjustment|denial|CARC) code:?\s*#?\s*(\d{1,3})\b/gi;

/** Known reason codes in the text, first occurrence of each, in reading order. */
export function findDenialCodes(text: string): FoundCode[] {
  const out: FoundCode[] = [];
  const seen = new Set<string>();
  const add = (raw: string, code: number, start: number, group?: GroupCode) => {
    const info = CARC[code];
    const key = `${group ?? ""}${code}`;
    if (!info || seen.has(key)) return;
    seen.add(key);
    out.push({ raw, group, code, info, start, end: start + raw.length });
  };
  for (const m of text.matchAll(GROUPED)) add(m[0], Number(m[2]), m.index!, m[1] as GroupCode);
  for (const m of text.matchAll(LABELLED)) add(m[0], Number(m[1]), m.index!);
  return out.sort((a, b) => a.start - b.start);
}
