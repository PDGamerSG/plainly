import { pickAmountDue, isTableRow } from "./amounts";
import { findDeadlines } from "./deadlines";
import {
  classify,
  evidenceFor,
  findMoney,
  findRates,
  formatDate,
  formatMoney,
  guessIssuer,
  labelForMoney,
  lastColumnIsDue,
  moneyKind,
  segmentAt,
  segments,
  todayIso,
} from "./extract";
import { amountDue, nextDeadline } from "./headline";
import { detectClauses, detectDuplicateCharges } from "./risks";
import { readability, type Readable } from "./readable";
import { assessScam } from "./scam";
import {
  DOC_TYPE_LABELS,
  type ActionItem,
  type Analysis,
  type Deadline,
  type DocType,
  type Fact,
  type MoneyItem,
  type Risk,
  type Severity,
} from "./types";

export interface RulesOptions {
  now?: Date;
  redactionCount?: number;
}

export function analyzeWithRules(text: string, opts: RulesOptions = {}): Analysis {
  const now = opts.now ?? new Date();
  const segs = segments(text);
  // "Pay or quit" notices use lease words, but they start a legal process.
  const docType = EVICTION_NOTICE.test(text) ? "legal_notice" : classify(text);
  const issuer = guessIssuer(text);
  const words = text.split(/\s+/).filter(Boolean).length;
  const isMessage = docType === "message" || words < 140;

  const today = todayIso(now);

  /* Dates */
  const found = findDeadlines(text, segs, { now, isMessage });
  const docDate = found.docDate;
  /* Scam */
  const scam = assessScam(text, segs, { isMessage });
  const isScam = scam.verdict === "likely_scam";
  // A date in a scam is only pressure. Showing it as a deadline would help the scammer.
  const deadlines = isScam ? [] : found.deadlines;

  /* Money */
  const money: MoneyItem[] = [];
  const allFound = findMoney(text).slice(0, 400);
  // The report shows one amount to pay, so one amount is marked "due" and no other.
  const notABill = NOT_A_BILL.test(text);
  const picked = notABill || isScam ? undefined : pickAmountDue(text, allFound, { segs, docType, baseDate: docDate ?? today, today, words });
  allFound.forEach((f, i) => {
    if (i >= 40 && f !== picked) return;
    const seg = segmentAt(segs, f.index);
    if (!seg) return;
    // Table rows ("MRI  $2,850.00  $0.00  $0.00  $2,850.00") carry several columns;
    // the last column is the one that matters (balance, "you may owe").
    const tableRow = isTableRow(text, allFound, i);
    if (tableRow && allFound[i + 1] && allFound[i + 1].index < seg.end) return;
    const firstInRow = tableRow ? allFound.find((g) => g.index >= seg.start)! : f;
    const label = labelForMoney(seg, firstInRow.raw);
    const amount = f.negative ? -Math.abs(f.amount) : f.amount;
    // Same sentence, same amount twice ("deductible $1,500. Applied to date $1,500"): keep one.
    // Separate rows with equal amounts stay, because they may be duplicate charges.
    const same = money.find((m) => m.evidence.start === seg.start && m.amount === amount && m.currency === f.currency);
    if (same) {
      if (f === picked) same.kind = "due";
      return;
    }
    const kind = f === picked ? "due" : tableRow && !f.negative && lastColumnIsDue(text, seg.start) ? "charge" : moneyKind(seg, f);
    money.push({ id: `m-${money.length}`, label, amount, currency: f.currency, kind: kind === "due" && f !== picked ? "other" : kind, evidence: evidenceFor(seg) });
  });
  for (const r of findRates(text).slice(0, 8)) {
    const seg = segmentAt(segs, r.index);
    if (!seg || !/\b(apr|interest|rate|percent|annual|per annum|p\.a\.|increase|late)\b/i.test(seg.text)) continue;
    money.push({
      id: `m-${money.length}`,
      label: labelForMoney(seg, r.raw),
      amount: r.value,
      currency: "%",
      kind: "rate",
      evidence: evidenceFor(seg),
    });
  }
  const due = amountDue({ money });

  /* Risks */
  const clauses = [...detectDuplicateCharges(text, segs), ...detectClauses(text, segs, docType)];
  // Advice such as "set up a reminder to pay" is wrong for a scam. Only the harassment warning still applies.
  const risks: Risk[] = isScam ? clauses.filter((r) => r.rule === "loan_app_harassment") : clauses;
  const sevRank: Record<Severity, number> = { high: 0, medium: 1, low: 2 };
  risks.sort((a, b) => sevRank[a.severity] - sevRank[b.severity]);

  /* Facts */
  const facts: Fact[] = [{ label: "Type", value: DOC_TYPE_LABELS[docType] }];
  if (issuer) facts.push({ label: "From", value: issuer });
  if (docDate) facts.push({ label: "Dated", value: formatDate(docDate) });
  if (due) facts.push({ label: "Amount due", value: formatMoney(due.amount, due.currency) });
  const upcoming = nextDeadline({ deadlines }, today) ?? deadlines[0];
  if (upcoming) facts.push({ label: "Next date", value: `${formatDate(upcoming.date)} · ${upcoming.label.replace(/ \(.*\)$/, "")}` });

  const readable = readability(text);

  /* Actions and questions */
  const actions = buildActions({ docType, deadlines, risks, scam, due, readable });
  const questions = buildQuestions(docType, risks);

  /* Summary */
  const { summary, bottomLine } = buildSummary({ docType, issuer, due, deadlines, risks, scam, upcoming, today, notABill, readable });

  return {
    docType,
    title: issuer ? `${DOC_TYPE_LABELS[docType]} from ${issuer}` : DOC_TYPE_LABELS[docType],
    summary,
    bottomLine,
    facts,
    money,
    deadlines,
    risks,
    scam,
    actions,
    questions,
    sources: ["rules"],
    language: "en",
    readingLevel: "standard",
    stats: {
      words,
      redactions: opts.redactionCount ?? 0,
      readingMinutes: Math.max(1, Math.round(words / 230)),
    },
  };
}

const EVICTION_NOTICE = /\bnotice to (?:pay (?:rent )?or (?:quit|vacate)|quit|vacate)\b|\bpay rent or quit\b/i;

export const SCAM_BOTTOM_LINE = "Do not reply, click, call, or pay. Check with the organisation directly using contact details you already trust.";

/** Printed on insurance statements that list costs but do not ask for payment. */
const NOT_A_BILL = /\b(?:this is|it is) not (?:a|your) bill\b|\bnot a bill\b/i;

const flagsText = (n: number) => (n === 1 ? "the important flag" : `the ${n} important flags`);

function buildActions(a: {
  docType: DocType;
  deadlines: Deadline[];
  risks: Risk[];
  scam: Analysis["scam"];
  due?: MoneyItem;
  readable: Readable;
}): ActionItem[] {
  const out: ActionItem[] = [];
  const add = (text: string, priority: Severity, dueDate?: string) => {
    if (!out.some((x) => x.text === text)) out.push({ id: `a-${out.length}`, text, priority, dueDate });
  };

  if (a.scam.verdict === "likely_scam") {
    add("Do not click any links, call numbers in the message, or send money or codes.", "high");
    add("Contact the organisation through its official website or a number you already trust.", "high");
    if (a.risks.some((r) => r.rule === "loan_app_harassment"))
      add("Do not pay under threat. Save screenshots, revoke the app's access to contacts and photos, and report it at sachet.rbi.org.in.", "high");
    add("Report the message (in the US: reportfraud.ftc.gov; in India: cybercrime.gov.in or 1930).", "medium");
    return out;
  }
  const has = (rule: string) => a.risks.some((r) => r.rule === rule);
  const payBy = a.deadlines.find((d) => d.label.startsWith("Payment"));
  if (has("duplicate_charge")) {
    add("Request an itemized bill and dispute the duplicate charge before paying.", "high", payBy?.date);
    if (payBy) add(`Ask them to pause late fees while they check. The payment date is ${formatDate(payBy.date)}.`, "high", payBy.date);
  }
  for (const d of a.deadlines.filter((d) => d.severity === "high").slice(0, 3)) {
    if (d === payBy && has("duplicate_charge")) continue;
    if (d.label.startsWith("Payment") && a.due) add(`Pay ${formatMoney(a.due.amount, a.due.currency)} or arrange a payment plan by ${formatDate(d.date)}.`, "high", d.date);
    else add(`${d.label.replace(/ \(.*\)$/, "")}: ${formatDate(d.date)}.`, "high", d.date);
  }
  if (has("collections")) add("Respond before the deadline to protect your credit. Ask for proof of the debt if unsure.", "high");
  if (has("loan_app_harassment")) add("Do not pay under threat. Save screenshots and report the app at sachet.rbi.org.in and cybercrime.gov.in (or call 1930).", "high");
  if (has("court_summons")) add("File a response or appear by the court's deadline, even if you owe the money. Contact legal aid today.", "high");
  if (has("eviction")) add("Contact legal aid or a housing counselor now. Do not ignore an eviction or foreclosure notice.", "high");
  if (has("disconnection")) add("Call the provider before the cut-off date to ask for a payment arrangement or hardship protection.", "high");
  if (has("repossession")) add("Talk to the lender before a payment is missed to ask about a deferment or a new plan.", "medium");
  if (has("out_of_network")) add("Call your insurer and ask why this was not covered. Request an appeal if it should be.", "high");
  if (a.docType === "medical_bill" && a.due) add("Ask the hospital for its financial assistance policy. Many give free or reduced care based on income.", "medium");
  if (has("response_required")) add("Send your response in a way you can prove (portal, tracked mail) and keep a copy.", "high");
  if (has("auto_renewal") || has("cancellation_notice")) add("Add the cancellation window to your calendar now.", "medium");
  if (has("arbitration")) add("Check for an arbitration opt-out window and decide whether to use it.", "medium");
  if (has("rate_change")) add("Find the rate after the promotion ends and work out the yearly cost.", "medium");
  if (has("early_termination")) add("Get the early termination fee in writing before signing.", "medium");
  if (a.scam.verdict === "be_careful") add("Verify the sender through an official channel before acting on this.", "medium");
  if (!out.length && a.readable === "unclear") add("Take a sharper photo in good light, or paste the text, so it can be checked.", "medium");
  else if (!out.length && a.readable === "other_language") add("Ask for the AI explanation, or show this to someone who reads the language.", "medium");
  else if (!out.length) add(a.risks.length ? "Read the flagged lines, then file this document somewhere you can find it." : "Nothing to do now. Keep this somewhere you can find it.", "low");
  return out;
}

const DOC_QUESTIONS: Partial<Record<DocType, string[]>> = {
  medical_bill: [
    "Can you send me an itemized bill with billing codes?",
    "Has this been billed to my insurance, and what did they pay?",
    "Do you offer financial assistance, a discount for prompt payment, or a payment plan?",
  ],
  insurance: ["Why was this claim denied or reduced?", "How do I file an appeal, and what is the deadline?"],
  lease: [
    "Which fees are refundable, and when is the deposit returned?",
    "How much notice do I need to give to leave, and is there a fee?",
  ],
  loan_credit: ["What is the total amount I will repay over the full term?", "What is the rate after any promotional period?"],
  utility_bill: ["Is this reading actual or estimated?", "Am I on the cheapest plan for my usage?"],
  tax_government: ["What exactly are you asking me to provide?", "Can I get an extension if I need more time?"],
  subscription_contract: ["How do I cancel, and by when?", "Will the price change after the first term?"],
  legal_notice: ["Can you send written verification of this debt?", "Who is the original creditor?"],
  employment: ["Is the non-compete negotiable?", "What is the notice period on both sides?"],
};

function buildQuestions(docType: DocType, risks: Risk[]): string[] {
  const eviction = risks.some((r) => r.rule === "eviction") && docType === "legal_notice";
  const q = eviction
    ? ["If I pay what is owed, can I stay, and by what date?", "Has a court case been filed?", "Can we agree a payment plan in writing?"]
    : [...(DOC_QUESTIONS[docType] ?? [])];
  if (risks.some((r) => r.rule === "duplicate_charge")) q.unshift("Why is the same service listed twice?");
  if (risks.some((r) => r.rule === "arbitration")) q.push("Is there a way to opt out of arbitration?");
  return q.slice(0, 5);
}

function buildSummary(a: {
  docType: DocType;
  issuer?: string;
  due?: MoneyItem;
  deadlines: Deadline[];
  risks: Risk[];
  scam: Analysis["scam"];
  upcoming?: Deadline;
  today: string;
  notABill: boolean;
  readable: Readable;
}): { summary: string; bottomLine: string } {
  const typeLabel = DOC_TYPE_LABELS[a.docType].toLowerCase();
  if (a.scam.verdict === "likely_scam") {
    const top = a.scam.signals.slice(0, 3).map((s) => s.title.toLowerCase());
    return {
      summary: `This looks like a scam message. It shows ${a.scam.signals.length} warning signs, including: ${top.join("; ")}. Real banks, tax offices and delivery companies do not ask for codes, gift cards or crypto, and do not threaten you over a text or email.`,
      bottomLine: SCAM_BOTTOM_LINE,
    };
  }
  const parts: string[] = [];
  parts.push(`This is ${/^[aeiou]/.test(typeLabel) ? "an" : "a"} ${typeLabel}${a.issuer ? ` from ${a.issuer.replace(/\.$/, "")}` : ""}.${a.notABill ? " It is not a bill." : ""}`);
  const payDeadline = a.deadlines.find((d) => d.label.startsWith("Payment"));
  if (a.due) {
    parts.push(
      `It says you owe ${formatMoney(a.due.amount, a.due.currency)}${payDeadline ? `, due ${formatDate(payDeadline.date)}` : ""}.`,
    );
  } else if (a.upcoming) {
    parts.push(`The most important date is ${formatDate(a.upcoming.date)} (${a.upcoming.label.replace(/ \(.*\)$/, "").toLowerCase()}).`);
  }
  const high = a.risks.filter((r) => r.severity === "high");
  if (a.risks.length) {
    parts.push(
      `We found ${a.risks.length} thing${a.risks.length === 1 ? "" : "s"} worth checking${high.length ? `, ${high.length} of them important` : ""}: ${a.risks
        .slice(0, 3)
        .map((r) => r.title.toLowerCase())
        .join("; ")}.`,
    );
  } else if (a.scam.verdict !== "likely_safe") {
    parts.push(`It has signs that also appear in scams: ${a.scam.signals.slice(0, 3).map((s) => s.title.toLowerCase()).join("; ")}.`);
  } else if (a.readable === "clear") {
    parts.push("Nothing unusual stood out in the terms we check for.");
  }
  if (a.deadlines.length > 1) parts.push(`There are ${a.deadlines.length} dates to keep track of.`);

  const payBy = a.deadlines.find((d) => d === a.upcoming && /^(?:Pay|Respond)/.test(d.label));
  const official = a.docType === "tax_government" || a.docType === "legal_notice";
  const exit = a.deadlines.find((d) => /^Last day/.test(d.label));
  const offer = a.deadlines.find((d) => d.label === "Offer expires");
  // Contracts and offers: the useful advice is what to read before signing, not the date the other side set.
  const toSign = ["lease", "loan_credit", "employment", "subscription_contract"].includes(a.docType) && !a.due && !(exit && exit.date < a.today);
  let bottomLine: string;
  // Warning signs come first: advice to pay by a date would be the wrong advice here.
  if (a.scam.score >= 40) bottomLine = "This has several warning signs of a scam. Do not pay, click or share anything until you have checked with the sender, using contact details you already trust.";
  else if (a.risks.some((r) => r.rule === "duplicate_charge")) bottomLine = "Don't pay yet. Ask for an itemized bill and question the duplicate charge first.";
  else if (a.notABill) {
    const appeal = a.deadlines.find((d) => /appeal/i.test(d.label) && d.date >= a.today);
    bottomLine = `This is not a bill, so don't pay from it. ${appeal ? `If you disagree with what was covered, ask why and appeal by ${formatDate(appeal.date)}.` : "Wait for the provider's bill and compare the two."}`;
  } else if (high.length && toSign) {
    const next = exit
      ? ` If you have already signed, the ${exit.label.replace(/ \(.*\)$/, "").toLowerCase()} is ${formatDate(exit.date)}.`
      : !offer
        ? ""
        : offer.date < a.today
          ? ` The offer expired on ${formatDate(offer.date)}, so ask if it is still open.`
          : ` The offer is open until ${formatDate(offer.date)}, so take your time.`;
    bottomLine = `Read ${flagsText(high.length)} before you sign.${next}`;
  } else if (high.length && a.upcoming && a.upcoming.date < a.today) bottomLine = `The date in this document, ${formatDate(a.upcoming.date)}, has passed. Contact them now, and read ${flagsText(high.length)} first.`;
  else if (high.length && a.upcoming) bottomLine = `Act before ${formatDate(a.upcoming.date)}. Read ${flagsText(high.length)} first.`;
  else if (high.length) bottomLine = `Read ${flagsText(high.length)} before you sign or pay.`;
  else if (a.readable === "other_language" && !a.due) bottomLine = "This is not in English, and the built-in rules may have missed something. Use the AI explanation, or ask someone who reads this language.";
  else if (a.readable === "unclear" && !a.due && !a.upcoming) bottomLine = "There is not enough readable text here to check. Try a sharper photo, or paste the text.";
  else if (a.scam.verdict === "be_careful") bottomLine = "Check that the sender is real before you act. Something here also appears in scams.";
  else if (a.due && a.upcoming && payBy) bottomLine = `It asks you to pay ${formatMoney(a.due.amount, a.due.currency)}. Check the amount is right, then pay or reply by ${formatDate(a.upcoming.date)}.`;
  else if (a.due) bottomLine = `It asks you to pay ${formatMoney(a.due.amount, a.due.currency)}. Check the amount is right before you pay.${a.readable === "other_language" ? " The rest is not in English, so ask someone who reads it." : ""}`;
  else if (official) bottomLine = a.upcoming ? `This is an official notice. Read what it asks for and act by ${formatDate(a.upcoming.date)}.` : "This is an official notice. Read what it asks for, and contact the office if you disagree or are not sure.";
  else if (a.upcoming) bottomLine = `Nothing alarming. Note ${formatDate(a.upcoming.date)} in your calendar.`;
  else bottomLine = "Nothing alarming found. Keep it for your records.";
  return { summary: parts.join(" "), bottomLine };
}
