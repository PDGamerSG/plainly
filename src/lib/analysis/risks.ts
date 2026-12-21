import type { DocType, Risk, Severity } from "./types";
import { evidenceFor, findMoney, formatMoney, labelForMoney, segmentAt, type Segment } from "./extract";

export interface ClauseRule {
  id: string;
  title: string;
  severity: Severity;
  pattern: RegExp;
  explanation: string;
  suggestion: string;
  /** Limit to these document types. Omit for all. */
  only?: DocType[];
}

/**
 * Clause library. Each rule is a pattern people miss and later regret.
 * Wording is written for a general reader, not a lawyer.
 */
export const CLAUSE_RULES: ClauseRule[] = [
  {
    id: "auto_renewal",
    title: "Renews automatically",
    severity: "medium",
    pattern: /\b(auto(?:matically)?[- ]?renew(?:s|al|ed)?|renews? automatically|will renew|convert(?:s)? automatically|automatically convert\w*|continuous service agreement|evergreen)\b/i,
    explanation: "The agreement continues and keeps charging you unless you cancel in time.",
    suggestion: "Put the cancellation deadline in your calendar now, even if you plan to stay.",
  },
  {
    id: "cancellation_notice",
    title: "Advance notice needed to cancel",
    severity: "medium",
    pattern: /\b(\d{1,3}|thirty|sixty|ninety)\s*(?:\(\d+\)\s*)?days?'?\s*(?:prior |advance |written )*notice\b|\bnotice of (?:cancellation|termination|non-renewal)\b/i,
    explanation: "You must tell them some time before you want to leave. Missing the window can lock you in for another term.",
    suggestion: "Work out the last day you can give notice and send it in writing, keeping a copy.",
  },
  {
    id: "early_termination",
    title: "Fee for leaving early",
    severity: "high",
    pattern: /\b(early termination|termination fee|cancellation fee|break fee|lease break|liquidated damages|exit fee|pre-?closure (?:charge|fee))\b/i,
    explanation: "Ending the agreement before the term is over costs extra.",
    suggestion: "Ask for the exact amount in writing and whether it reduces over time.",
  },
  {
    id: "arbitration",
    title: "Gives up your right to go to court",
    severity: "high",
    pattern: /\b(binding arbitration|mandatory arbitration|waive (?:your|any) right to (?:a )?(?:jury trial|sue|participate in a class)|class action waiver|class-action waiver)\b/i,
    explanation: "Disputes go to a private arbitrator instead of a court, and you usually cannot join a group lawsuit.",
    suggestion: "Look for an opt-out window (often 30 days) and use it if you want to keep your rights.",
  },
  {
    id: "late_fee",
    title: "Late payment costs extra",
    severity: "medium",
    pattern: /\b(late (?:payment )?(?:fee|charge|penalty)|penalty (?:interest|charge)|charged? .{0,30}if (?:payment is )?(?:not received|late)|delayed payment (?:charge|surcharge))\b/i,
    explanation: "Paying even a day late adds a fee or higher interest.",
    suggestion: "Set up a reminder a few days before the due date, or autopay the minimum.",
  },
  {
    id: "rate_change",
    title: "Rate can go up",
    severity: "high",
    pattern: /\b(variable rate|adjustable rate|rate (?:may|will|can) (?:increase|change|adjust)|introductory (?:rate|apr|period|price)|promotional (?:rate|apr|period|price)|penalty apr|after the (?:intro|promotional|introductory) period|price (?:may|will) increase)\b/i,
    explanation: "What you pay now is not what you will pay later. The price or interest rate can rise.",
    suggestion: "Find the rate after the promotion ends and calculate the real yearly cost.",
  },
  {
    id: "collections",
    title: "Threat of collections or credit damage",
    severity: "high",
    pattern: /\b(referred to (?:a )?collections?|collection agency|sent to collections|credit (?:bureau|reporting agenc(?:y|ies))|report(?:ed)? to (?:the )?credit|legal action|this is an attempt to collect a debt|debt collector|collection action|wage garnishment|garnish(?:ment|ed)?|attach(?:ment of)? (?:your )?(?:wages|bank account))\b/i,
    explanation: "Not responding could hurt your credit score or lead to legal action.",
    suggestion: "Respond before the deadline. You can ask for an itemized statement or proof of the debt first.",
  },
  {
    id: "disconnection",
    title: "Service could be cut off",
    severity: "high",
    pattern: /\b(disconnect(?:ed|ion)?|shut[- ]?off|termination of service|service (?:will|may) be (?:terminated|suspended|interrupted)|suspend(?:ed)? (?:your )?service)\b/i,
    explanation: "If this is not paid or answered, they may stop your electricity, water, gas, phone or internet.",
    suggestion: "Call before the cut-off date to ask for a payment arrangement or medical or hardship protection. Many places limit shut-offs in extreme weather or for medical needs.",
  },
  {
    id: "eviction",
    title: "Risk of losing your home",
    severity: "high",
    pattern: /\b(evict(?:ion|ed)?|notice to (?:quit|vacate)|pay (?:rent )?or quit|unlawful detainer|writ of possession|vacate the (?:premises|property|unit)|foreclos(?:e|ed|ure|ing)(?!\s+(?:charges?|fees?|penalt(?:y|ies)|amount|statement|of (?:the |your |this )?loan))(?! (?:the|your|this) loan))\b/i,
    explanation: "This is a step toward making you leave your home. It usually has strict deadlines, and ignoring it makes things worse.",
    suggestion: "Contact free legal aid or a housing counselor straight away, and answer by the date given. You usually have rights to a hearing.",
  },
  {
    id: "repossession",
    title: "They can take property back",
    severity: "high",
    pattern: /\b(repossess(?:ion|ed)?|seiz(?:e|ure)|right to take possession|recover the (?:vehicle|collateral))\b/i,
    explanation: "If payments stop, the lender can take back the car or other property tied to the loan, and you may still owe money afterward.",
    suggestion: "Talk to the lender before you miss a payment. Ask about deferment or a modified plan.",
  },
  {
    id: "court_summons",
    title: "You are being taken to court",
    severity: "high",
    pattern: /\b(summons|you (?:are|have been) (?:being )?sued|complaint (?:has been )?filed|appear (?:in|before) (?:the )?court|court date|hearing (?:is )?scheduled|default judgment)\b/i,
    explanation: "A court case has been started. If you do not respond or appear by the deadline, the court can rule against you automatically.",
    suggestion: "Write down the response deadline and court date now, and contact legal aid. Responding keeps your options open even if you owe the money.",
  },
  {
    id: "non_refundable",
    title: "Money is not refundable",
    severity: "medium",
    pattern: /\b(non-?refundable|no refunds?|not refundable|all sales are final|forfeit(?:ed|s)?)\b/i,
    explanation: "Money you pay may not come back, even if plans change.",
    suggestion: "Check exactly which payments are non-refundable before paying.",
  },
  {
    id: "liability_waiver",
    title: "Limits what they are responsible for",
    severity: "medium",
    pattern: /\b(hold harmless|indemnify|limitation of liability|not (?:be )?(?:liable|responsible) for|waive(?:s|r)? (?:all |any )?claims?|at your own risk|as is)\b/i,
    explanation: "If something goes wrong, the other side has limited what it will pay for, and you may have to cover their costs.",
    suggestion: "Ask what happens in the most likely problem cases, and get answers in writing.",
  },
  {
    id: "unilateral_change",
    title: "They can change the terms",
    severity: "medium",
    pattern: /\b((?:we|company|lender|landlord) (?:may|reserves? the right to) (?:change|modify|amend|update)(?: these| the)? (?:terms|agreement|fees|prices)|at (?:our|its) (?:sole )?discretion|subject to change without notice|(?:may|can) (?:increase|raise|change) (?:the |your |monthly |annual )?(?:dues|fees|prices?|rent|rates?|premiums?) at any time)\b/i,
    explanation: "The other side can change prices or terms after you agree.",
    suggestion: "Check how they must notify you of changes and whether you can leave without a fee if they do.",
  },
  {
    id: "data_sharing",
    title: "Your data may be shared or sold",
    severity: "low",
    pattern: /\b(share (?:your )?(?:personal )?(?:information|data) with (?:our )?(?:third parties|partners|affiliates)|sell (?:your )?(?:personal )?(?:information|data)|marketing partners)\b/i,
    explanation: "Your personal information may go to other companies, often for marketing.",
    suggestion: "Look for a privacy opt-out and use it.",
  },
  {
    id: "prepayment_penalty",
    title: "Penalty for paying off early",
    severity: "medium",
    pattern: /\b((?:pre-?payment|pre-?closure|part[- ]payment|foreclosure) (?:penalt(?:y|ies)|charges?|fees?)|early (?:re)?payment (?:fee|charge|penalty))\b/i,
    explanation: "Paying the loan off early costs you a fee, which reduces the benefit of clearing debt.",
    suggestion: "Ask whether the penalty ends after a period, and compare against other lenders.",
    only: ["loan_credit", "other"],
  },
  {
    id: "balloon_payment",
    title: "Large final payment",
    severity: "high",
    pattern: /\b(balloon payment|final lump sum|residual (?:value|payment))\b/i,
    explanation: "Monthly payments look small because a big payment is due at the end.",
    suggestion: "Make sure you can afford the final payment or know how you would refinance it.",
  },
  {
    id: "out_of_network",
    title: "Out-of-network charges",
    severity: "high",
    pattern: /\b(out[- ]of[- ]network|not covered|non-covered|balance bill(?:ing)?|denied|claim (?:was )?(?:denied|rejected))\b/i,
    explanation: "Your insurance did not pay for part of this. Some of these charges can be disputed or appealed.",
    suggestion: "Ask your insurer why it was not covered, and request an appeal if you believe it should be.",
    only: ["medical_bill", "insurance", "other"],
  },
  {
    id: "security_deposit",
    title: "Deposit deductions",
    severity: "low",
    pattern: /\b(deduct(?:ed|ions?)? from (?:the )?(?:security )?deposit|deposit (?:will|may) be (?:retained|forfeited|withheld)|cleaning fee|carpet cleaning)\b/i,
    explanation: "Parts of your deposit may be kept for cleaning or damage.",
    suggestion: "Photograph the property at move-in and move-out, with dates.",
    only: ["lease", "other"],
  },
  {
    id: "rent_increase",
    title: "Rent can increase",
    severity: "medium",
    pattern: /\b(rent (?:will|may|shall) (?:increase|be increased|escalate)|annual (?:rent )?(?:increase|escalation)|escalation clause)\b/i,
    explanation: "Your rent is set to go up during or after the term.",
    suggestion: "Calculate what you will pay in year two and check local rent increase limits.",
    only: ["lease", "other"],
  },
  {
    id: "non_compete",
    title: "Limits where you can work next",
    severity: "high",
    pattern: /\b(non-?compete|not (?:to )?(?:engage|work) (?:in|for) (?:any )?compet|restrictive covenant|non-?solicit(?:ation)?)\b/i,
    explanation: "You may be blocked from working for competitors or contacting clients after you leave.",
    suggestion: "Check how long it lasts and where it applies. Some places limit or ban these clauses.",
  },
  {
    id: "hard_to_cancel",
    title: "Made hard to cancel",
    severity: "medium",
    pattern: /\bcancel\w*\b.{0,80}\b(certified mail|registered post|in person only|by mail only)\b|\bcancel\w* by (?:phone|telephone|e-?mail|online)[^.]{0,40}\bnot (?:be )?accepted\b/i,
    explanation: "Cancelling needs a letter, a visit or a special method, which makes it easy to miss the window and keep paying.",
    suggestion: "Send the cancellation the required way early, keep proof of delivery, and check whether local law lets you cancel online.",
  },
  {
    id: "repayment_clawback",
    title: "You may have to pay money back if you leave",
    severity: "high",
    pattern: /\b(repay\w*|reimburse\w*|pay back)\b.{0,60}\b(training|relocation|sign[- ]on|joining bonus|bonus|tuition)\b|\b(training|relocation|sign[- ]on)\b.{0,40}\b(repay\w*|clawback|claw back)\b|\bservice (?:bond|agreement)\b/i,
    explanation: "Leaving before a set date means paying back training, relocation or bonus money, sometimes taken from your final pay.",
    suggestion: "Ask for the amount to reduce month by month, and check whether local law allows deducting it from wages.",
    only: ["employment", "other"],
  },
  {
    id: "ip_personal_time",
    title: "Claims work you do on your own time",
    severity: "medium",
    pattern: /\b(including|even) (?:on|during|in) (?:your )?(?:personal|own|free) time\b|\boutside (?:of )?working hours\b.{0,60}\b(belong|property|own)\b/i,
    explanation: "Side projects and ideas you create outside work could belong to the employer.",
    suggestion: "Ask to limit it to work done for the company or with its equipment, and list any existing projects you want to keep.",
    only: ["employment", "other"],
  },
  {
    id: "at_will",
    title: "Job can end at any time",
    severity: "low",
    pattern: /\bat[- ]will\b/i,
    explanation: "Either side can end the job without notice or a reason, so there is no guaranteed notice period or severance.",
    suggestion: "Ask whether there is any notice or severance policy, and get it in writing.",
    only: ["employment"],
  },
  {
    id: "contractual_writeoff",
    title: "Some charges may not be yours to pay",
    severity: "high",
    pattern: /\bCO[- ]?(?:4|5|11|16|18|29|45|97|197)\b/,
    explanation: "A CO (contractual obligation) code means the provider is expected to absorb that amount, often because of a coding error, a late filing, a missing authorization or a price above the agreed rate. An in-network provider normally cannot bill you for it.",
    suggestion: "Compare your bill with this statement. If the provider bills you for a CO amount, ask them to remove it or resubmit the claim.",
    only: ["insurance", "medical_bill"],
  },
  {
    id: "loan_app_harassment",
    title: "Illegal debt-recovery threats",
    severity: "high",
    pattern: /\b((?:send|message|call|inform|tell) (?:all |each of )?your (?:contacts|contact list|family|relatives|friends|colleagues|employer)|(?:morphed|obscene|edited) (?:photos?|pictures?)|(?:fraud|defaulter) poster|make you viral)\b/i,
    explanation: "Threatening to contact your family, friends or employer, or to share edited photos, is harassment. In India, RBI rules bar lenders and their agents from contacting your contacts this way, and many apps that do it are not authorised lenders at all.",
    suggestion: "Do not pay under threat. Screenshot the messages, revoke the app's access to contacts and photos, report it at sachet.rbi.org.in and cybercrime.gov.in (or call 1930), and tell the people in your contacts not to respond.",
  },
  {
    id: "response_required",
    title: "A response is required",
    severity: "high",
    pattern: /\b(you must (?:respond|reply|appeal|file|submit)|failure to (?:respond|reply|comply)(?!\)?:)|failure to pay(?!\)?:) (?:will|may|by|within|this)|if you do not (?:respond|reply|pay|act)|right to appeal|request (?:a )?hearing)\b/i,
    explanation: "Ignoring this letter has consequences. There is a window to respond or appeal.",
    suggestion: "Note the deadline and send your response in a way you can prove, such as tracked mail or an online portal.",
  },
  {
    id: "personal_guarantee",
    title: "You are personally responsible",
    severity: "high",
    pattern: /\b(personal(?:ly)? guarantee|jointly and severally|co-?signer|guarantor shall)\b/i,
    explanation: "You can be made to pay the full amount yourself, even if others are also on the agreement.",
    suggestion: "Only sign if you could afford to cover the whole amount.",
  },
];

const NEGATION_BEFORE = /(?:\b(?:no|not|never|without|nor|neither|zero|cannot|free of|waived?)|n['’]t)(?:\s+[\w'’/-]+){0,4}\s*$/i;
const NEGATION_AFTER = /^\s{0,20}(?:[:\-–.]{0,30}\s{0,20}(?:no\b(?!\.\s{0,3}\d|\s+(?:later|more|less))|none\b|nil\b|n\/a\b|not applicable\b|[$₹£€]\s?0(?:\.00)?(?!\d|\.))|(?:is|are|was|were|will be|has been|have been|does|do|shall)\s+(?:not\b|waived\b|nil\b|free\b))/i;

/** "There is no cancellation fee" and "Prepayment penalty: No" say the clause does not apply. */
function isNegated(text: string, seg: Segment, start: number, end: number): boolean {
  // Look only as far back as the clause goes, so "not received by the 5th, a late fee applies" still counts.
  const clause = text.slice(Math.max(seg.start, start - 80), start).split(/[.,;:!?()]/).at(-1)!;
  if (NEGATION_BEFORE.test(clause) && !/\b(?:if|unless|failure|when|not only)\b/i.test(clause)) return true;
  return NEGATION_AFTER.test(text.slice(end, Math.min(seg.end, end + 60)));
}

function firstRealMatch(text: string, segs: Segment[], pattern: RegExp): Segment | undefined {
  let tries = 0;
  for (const m of text.matchAll(new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`))) {
    if (++tries > 200) return undefined;
    const seg = segmentAt(segs, m.index);
    if (seg && !isNegated(text, seg, m.index, m.index + m[0].length)) return seg;
  }
  return undefined;
}

export function detectClauses(text: string, segs: Segment[], docType: DocType): Risk[] {
  const risks: Risk[] = [];
  for (const rule of CLAUSE_RULES) {
    if (rule.only && !rule.only.includes(docType)) continue;
    const hit = firstRealMatch(text, segs, rule.pattern);
    if (!hit) continue;
    const seg = hit;
    risks.push({
      id: `rule-${rule.id}`,
      rule: rule.id,
      title: rule.title,
      explanation: rule.explanation,
      suggestion: rule.suggestion,
      severity: rule.severity,
      evidence: evidenceFor(seg),
    });
  }
  return risks;
}

/** Same description and same amount on two different lines. */
export function detectDuplicateCharges(text: string, segs: Segment[]): Risk[] {
  const seen = new Map<string, Segment>();
  const risks: Risk[] = [];
  for (const f of findMoney(text).slice(0, 500)) {
    if (f.negative) continue;
    const seg = segmentAt(segs, f.index);
    if (!seg) continue;
    const label = labelForMoney(seg, f.raw).toLowerCase().replace(/\s+/g, " ");
    if (label.length < 4 || /total|balance|due|subtotal|payment/.test(label)) continue;
    const key = `${label}|${f.amount}`;
    const prev = seen.get(key);
    if (prev && prev.start !== seg.start) {
      risks.push({
        id: `dup-${risks.length}`,
        rule: "duplicate_charge",
        title: "Possible duplicate charge",
        explanation: `"${labelForMoney(seg, f.raw)}" appears twice for ${formatMoney(f.amount, f.currency)}. Billing duplicates are a common error.`,
        suggestion: "Ask for an itemized bill and confirm whether this was really done twice.",
        severity: "high",
        evidence: evidenceFor(seg),
      });
    } else {
      seen.set(key, seg);
    }
  }
  return risks;
}
