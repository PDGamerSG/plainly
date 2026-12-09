/**
 * Plain-language definitions for the jargon that shows up in bills,
 * contracts and notices. Matching is deterministic and runs on the
 * already-masked text, so it works offline and never needs a model.
 */

export interface GlossaryEntry {
  term: string;
  /** Extra spellings or forms that mean the same thing. */
  aliases?: string[];
  definition: string;
  /** Optional practical tip shown under the definition. */
  tip?: string;
}

export interface GlossaryHit extends GlossaryEntry {
  /** First place the term appears in the text. */
  start: number;
  end: number;
  quote: string;
  occurrences: number;
}

export const GLOSSARY: GlossaryEntry[] = [
  // Health and insurance
  {
    term: "Deductible",
    definition: "The amount you pay for covered care each year before your insurance starts paying.",
    tip: "Ask how much of your deductible is already used this year.",
  },
  {
    term: "Coinsurance",
    definition: "Your share of a covered bill as a percentage, paid after the deductible. 20% coinsurance means you pay 20 cents of every dollar.",
  },
  {
    term: "Copay",
    aliases: ["copayment", "co-pay"],
    definition: "A fixed amount you pay for a visit or prescription, such as $30 per appointment.",
  },
  {
    term: "Out-of-pocket maximum",
    aliases: ["out of pocket maximum", "out-of-pocket max", "OOP max"],
    definition: "The most you pay for covered care in a plan year. After you reach it, the plan pays 100% of covered costs.",
  },
  {
    term: "Explanation of Benefits",
    aliases: ["EOB"],
    definition: "A statement from your insurer showing what was billed, what they paid and what you may owe. It is not a bill.",
    tip: "Compare it line by line with the provider's bill before you pay.",
  },
  {
    term: "Allowed amount",
    aliases: ["allowed charge", "negotiated rate"],
    definition: "The maximum price your insurer agreed to for a service. In network, you should not be billed above it.",
  },
  {
    term: "Balance billing",
    definition: "When a provider bills you for the difference between their price and what your insurer allowed. Often not allowed for in-network or emergency care.",
  },
  {
    term: "In-network",
    aliases: ["in network"],
    definition: "Doctors and facilities that have a contract with your insurer, usually at lower prices for you.",
  },
  {
    term: "Out-of-network",
    aliases: ["out of network"],
    definition: "Providers without a contract with your insurer. They can cost much more, and less of the bill may count toward your limits.",
  },
  {
    term: "Prior authorization",
    aliases: ["pre-authorization", "preauthorization", "prior auth"],
    definition: "Approval your insurer requires before some care is covered.",
  },
  {
    term: "Premium",
    definition: "The regular amount you pay to keep an insurance policy active, whether or not you use it.",
  },
  {
    term: "Itemized bill",
    aliases: ["itemized statement"],
    definition: "A bill that lists every service, supply and charge separately, with codes. You can ask for one.",
    tip: "Itemized bills make duplicate or wrong charges easier to spot.",
  },
  {
    term: "CPT code",
    aliases: ["CPT"],
    definition: "A standard five-digit code for a medical procedure or visit. The code decides what you are charged.",
  },
  {
    term: "Good faith estimate",
    definition: "A written cost estimate that uninsured or self-pay patients in the US can ask for before scheduled care.",
  },
  // Credit and loans
  {
    term: "APR",
    aliases: ["annual percentage rate"],
    definition: "The yearly cost of borrowing, including interest and some fees, as a percentage.",
    tip: "Compare APRs, not monthly payments, when choosing between offers.",
  },
  {
    term: "Promotional rate",
    aliases: ["introductory rate", "intro APR", "teaser rate"],
    definition: "A low rate that lasts only for a set period, then jumps to a higher standard rate.",
  },
  {
    term: "Deferred interest",
    definition: "Interest that builds up quietly during a promotion. If the balance is not fully paid by the end, all of it can be charged at once.",
  },
  {
    term: "Principal",
    definition: "The amount you borrowed, not counting interest or fees.",
  },
  {
    term: "Minimum payment",
    aliases: ["minimum due", "minimum amount due"],
    definition: "The smallest payment that keeps the account in good standing. Paying only this usually costs much more in interest.",
  },
  {
    term: "Grace period",
    definition: "Time after a due date or statement before interest or a late fee applies.",
  },
  {
    term: "Late fee",
    aliases: ["late charge", "late payment fee"],
    definition: "A charge added when a payment arrives after the due date.",
  },
  {
    term: "Balance transfer",
    definition: "Moving debt from one card or loan to another, usually for a lower rate, often with a fee of 3 to 5%.",
  },
  {
    term: "Prepayment penalty",
    aliases: ["early repayment charge", "foreclosure charge"],
    definition: "A fee for paying off a loan early.",
  },
  {
    term: "Collateral",
    definition: "Property the lender can take if you do not repay, such as a car for an auto loan.",
  },
  {
    term: "Co-signer",
    aliases: ["cosigner"],
    definition: "Someone who agrees to pay the debt if the borrower does not. They are fully responsible for it.",
  },
  {
    term: "Guarantor",
    definition: "The person legally responsible for paying. On a medical bill this is the patient or, for a child, a parent. On a loan or lease it is someone who backs the debt.",
  },
  {
    term: "Credit score",
    aliases: ["CIBIL score", "FICO"],
    definition: "A number that sums up how reliably you have repaid debt. Lenders use it to decide whether to lend and at what rate.",
  },
  {
    term: "Charge-off",
    aliases: ["charged off"],
    definition: "When a lender writes off a debt as unlikely to be paid. You still owe it, and it hurts your credit.",
  },
  {
    term: "Statute of limitations",
    aliases: ["time-barred"],
    definition: "The time limit for a creditor to sue you over a debt. A small payment can sometimes restart it.",
    tip: "Check your local limit before paying an old debt.",
  },
  {
    term: "Validation notice",
    aliases: ["debt validation", "validation of debt"],
    definition: "A notice a debt collector must send listing the debt and how to dispute it. In the US you have 30 days to dispute.",
  },
  {
    term: "Autopay",
    aliases: ["auto-pay", "automatic payment", "auto-debit", "ECS mandate", "NACH mandate"],
    definition: "Permission for a company to take payments from your account automatically.",
  },
  // Housing
  {
    term: "Security deposit",
    definition: "Money held by the landlord to cover unpaid rent or damage, returned after you move out minus allowed deductions.",
    tip: "Photograph the home at move-in and move-out.",
  },
  {
    term: "Escrow",
    definition: "Money held by a neutral party, often to pay property taxes and insurance on a mortgage.",
  },
  {
    term: "Automatic renewal",
    aliases: ["auto-renew", "auto renew", "automatically renew", "evergreen"],
    definition: "The contract continues for a new term unless you cancel by a set date.",
    tip: "Put the cancellation deadline in your calendar now.",
  },
  {
    term: "Notice period",
    aliases: ["written notice"],
    definition: "How far in advance you must tell the other side before ending or changing the agreement.",
  },
  {
    term: "Sublet",
    aliases: ["sublease", "subletting"],
    definition: "Renting your place, or part of it, to someone else while you are still the tenant.",
  },
  {
    term: "Joint and several",
    aliases: ["jointly and severally"],
    definition: "Each person who signed can be made to pay the whole amount, not just their share.",
  },
  {
    term: "Indemnify",
    aliases: ["indemnification", "hold harmless"],
    definition: "You agree to cover the other side's losses or legal costs in certain situations.",
  },
  // Contracts and legal
  {
    term: "Arbitration",
    aliases: ["binding arbitration"],
    definition: "Disputes go to a private arbitrator instead of a court. You often give up the right to sue or join a class action.",
  },
  {
    term: "Class action waiver",
    definition: "You agree not to join a group lawsuit against the company.",
  },
  {
    term: "Liquidated damages",
    definition: "A fixed amount you agree to pay if you break the contract, set in advance.",
  },
  {
    term: "Early termination fee",
    aliases: ["cancellation fee", "termination fee"],
    definition: "A charge for ending a contract before its term is up.",
  },
  {
    term: "Non-compete",
    aliases: ["non compete", "noncompete"],
    definition: "A promise not to work for competitors or start a competing business for a period after leaving.",
  },
  {
    term: "At-will",
    aliases: ["at will employment"],
    definition: "Either side can end the job at any time for most reasons, without notice.",
  },
  {
    term: "Severability",
    definition: "If one part of the contract is invalid, the rest still applies.",
  },
  {
    term: "Garnishment",
    aliases: ["wage garnishment", "garnish"],
    definition: "A court order letting a creditor take money directly from your pay or bank account.",
  },
  {
    term: "Lien",
    definition: "A legal claim on property until a debt is paid.",
  },
  {
    term: "Judgment",
    aliases: ["default judgment"],
    definition: "A court's decision that you owe money. A default judgment is issued when you do not respond in time.",
    tip: "Never ignore court papers. Responding on time keeps your options open.",
  },
  // Tax and government
  {
    term: "Assessment",
    definition: "The tax authority's calculation of what you owe.",
  },
  {
    term: "Underreported income",
    aliases: ["underreporting", "CP2000"],
    definition: "The tax authority thinks income on your return does not match what employers or banks reported.",
    tip: "You can agree or send documents to dispute it. Reply by the date on the notice.",
  },
  {
    term: "Penalty",
    definition: "An extra charge for filing or paying late, or for an error.",
  },
  {
    term: "Withholding",
    aliases: ["TDS", "tax deducted at source"],
    definition: "Tax taken out of your pay or payments before you receive them.",
  },
  {
    term: "Refund offset",
    aliases: ["offset"],
    definition: "Your refund is used to pay another debt you owe, such as back taxes or student loans.",
  },
  // Bills and subscriptions
  {
    term: "Prorated",
    aliases: ["pro rata", "proration"],
    definition: "Charged only for the part of the period you used.",
  },
  {
    term: "Billing cycle",
    aliases: ["billing period", "statement period"],
    definition: "The span of days a bill or statement covers.",
  },
  {
    term: "Surcharge",
    definition: "An extra fee added on top of the normal price.",
  },
  {
    term: "Free trial",
    aliases: ["trial period"],
    definition: "A no-cost period that often turns into a paid plan automatically unless you cancel.",
  },
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function patternFor(entry: GlossaryEntry): RegExp {
  const forms = [entry.term, ...(entry.aliases ?? [])]
    .sort((a, b) => b.length - a.length)
    .map((f) => escape(f).replace(/[\s-]+/g, "[\\s-]+"));
  // Short all-caps acronyms (APR, EOB, CPT, TDS) must match case-sensitively.
  return new RegExp(`\\b(?:${forms.join("|")})\\b`, "gi");
}

const ACRONYMS = new Set(["APR", "EOB", "CPT", "TDS", "FICO", "OOP max"]);

/** Terms from the glossary that appear in the text, in reading order. */
export function findTerms(text: string): GlossaryHit[] {
  const hits: GlossaryHit[] = [];
  for (const entry of GLOSSARY) {
    const re = patternFor(entry);
    let first: RegExpExecArray | null = null;
    let count = 0;
    for (const m of text.matchAll(re)) {
      const raw = m[0];
      // Acronyms only count in capitals, so "apr" inside prose does not match.
      const isAcronymForm = [entry.term, ...(entry.aliases ?? [])].some(
        (f) => ACRONYMS.has(f) && f.toLowerCase() === raw.toLowerCase(),
      );
      if (isAcronymForm && raw !== raw.toUpperCase()) continue;
      if (!first) first = m as RegExpExecArray;
      count++;
    }
    if (first && first.index !== undefined) {
      hits.push({
        ...entry,
        start: first.index,
        end: first.index + first[0].length,
        quote: first[0],
        occurrences: count,
      });
    }
  }
  // "Out-of-network" contains "network"; drop entries whose first match sits
  // inside a longer matched term (e.g. "Penalty" inside "Prepayment penalty").
  const kept = hits.filter(
    (h) => !hits.some((o) => o !== h && o.start <= h.start && o.end >= h.end && o.end - o.start > h.end - h.start && o.occurrences >= h.occurrences),
  );
  return kept.sort((a, b) => a.start - b.start);
}
