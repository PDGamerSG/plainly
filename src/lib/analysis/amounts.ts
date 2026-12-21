import type { DocType } from "./types";
import { addDays, findDates, findRelativeDeadlines, isLineAboveTotal, lastColumnIsDue, segmentAt, type FoundMoney, type Segment } from "./extract";

/**
 * Works out which single amount a document asks the reader to pay now.
 *
 * Every amount is scored by the words directly around it. A stated total to pay
 * beats a payment that will be taken, which beats a plain "Total" on an invoice.
 * Amounts that apply later (after the due date), partly (the minimum payment) or
 * already (previous balance, payments received) lose to the amount payable now.
 */

const STRONG = 100;
const IMPERATIVE = 90;
const SCHEDULED = 65;
const PARTIAL = 50;
const PLAIN_TOTAL = 40;

const STATED_DUE = new RegExp(
  "\\b(?:" +
    [
      "(?:amount|amt|balance|sum|total|bill|payment|dues?|money)(?: amount)? (?:is |are )?(?:now |currently |still )?(?:due|payable|owed|owing|outstanding|to pay|to be paid|you owe|you need to pay|you must pay)",
      "total amount (?:due|payable|of the debt|owed|to pay)",
      "total (?:now )?(?:due|payable|owed|owing|outstanding|to pay)",
      "net (?:amount )?payable",
      "outstanding (?:amount|balance|dues?)",
      "(?:new|statement|remaining|closing|total) balance",
      "(?:due|payable|to pay) now",
      "you (?:now |still |currently |may )?owe",
      "(?:patient|your) (?:responsibility|share|portion)",
      "(?:bill|fine|penalty|invoice|premium|tax|challan) (?:amount|amt)",
      "balance now",
    ].join("|") +
    ")\\b",
  "i",
);
const MISSED = /\b(?:missed|unpaid|overdue|outstanding)\b[^.$₹£€]{0,40}\b(?:payment|instal?lments?|rent|bill|fee|premium|charge|invoice)s?(?: of| is|:)?\s*$/i;
/** "Net tax payable: Rs. 14,320", "Rent owed: $2,310": the word right before the figure. */
const DUE_WORD_LAST = /\b(?:payable|due|owed|owing|outstanding|to pay)\W*$/i;
const BALANCE_LAST = /(?<!\b(?:available|avl\.?|account|current|ledger|savings|minimum) )\bbalance\W*$/i;
const BILLED_LAST = /(?<!\b(?:loan|maturity|insured|approved|sanctioned|billed|refund) )\b(?:premium|fare|bill|amount|instal?lment)(?: is|:)?\s*$/i;
const PAY_THIS = /(?<!\b(?:gross|net|take-home|base|back|sick|holiday|your) )\b(?:pay|remit|transfer|settle|send us)(?: us)?(?: (?:the|this|a))?(?: (?:total|full|amount|balance|sum|bill|fee))*(?: of)?\s*$/i;
const BARE_TOTAL = /(?<!\bsub[- ]?)\b(?:grand |invoice |final )?total\b(?<!subtotal)(?: amount| cost| charges?)?(?: \(?(?:incl|including|inc)\b[^$₹£€]*)?\W*$/i;

const EARLIER = /\b(?:previous|prior|opening|last (?:bill|month|month's|statement|invoice|period)|(?:brought|carried) forward|balance forward|already (?:paid|billed)|overpaid|principal)\b/i;
const LATER_BEFORE = /\bafter\b[^$₹£€]{0,40}$|\bif (?:paid|received|not paid) (?:late|after|by the due date)\b/i;
const LATER_AFTER = /^\W{0,3}(?:if (?:paid|received) |when paid |payable )?(?:after|from) (?:the )?(?:due date|\d|[A-Z][a-z]{2})/;
const MINIMUM = /\bmin(?:imum|\.)?\b/i;
const CONDITIONAL = /\b(?:if|unless|up to|would|could|estimated|for example|e\.g\.|avoid|save|instead of|limit|credit (?:line|limit)|deductible|maximum)\b/i;
const PENALTY = /\b(?:late|returned|re-?connection|bounce|cancell?ation|termination|joining|overdue|dishonou?r)\b[^.$₹£€]{0,30}\b(?:fee|charge|fine|penalty|surcharge)s?\b/i;
const RECURRING = /^\W{0,4}(?:a|an|per|each|every)\s?(?:month|mo|week|fortnight|quarter|year|yr|day|annum|hour|unit)\b/i;
const SETTLED_BEFORE = /\b(?:paid|received|credited|debited|refund(?:ed)?|reimbursed|deposited|sent you|we(?:'ve| have) sent|waive)\b[^.$₹£€]{0,28}$/i;
const SETTLED_AFTER = /^\W{0,3}(?:(?:was|has been|have been|is|were)\s)?(?:already )?(?:paid|received|debited|credited|refunded|deducted from your refund|in credit|credit\b|cr\b)/i;
/** Someone says the reader owes this. A claim in a dispute is not a bill. */
const CLAIMED = /\b(?:plaintiff|claimant|petitioner)\b[^.]{0,60}\b(?:says?|claims?|alleges?|states?|seeks?|demands?)\b[^.]{0,60}$/i;

const DUE_AFTER = /^[^.$₹£€]{0,60}\b(?:is|are|falls|now) (?:now )?(?:due|payable)\b|^\W{0,4}due\b/i;
const WILL_TAKE_AFTER = /^[^.$₹£€]{0,60}\bwill be (?:presented|debited|charged|collected|deducted|taken|billed|withdrawn)\b/i;
const WILL_TAKE_BEFORE = /\b(?:will|we'll|we’ll|going to|shall) (?:automatically )?(?:be )?(?:charged?|collect(?:ed)?|debit(?:ed)?|take|taken|bill(?:ed)?|renew(?: at| for)?|deduct(?:ed)?)\b[^.$₹£€]{0,20}$/i;
const FAILED_TO_TAKE = /\b(?:tried|trying|attempt\w{0,3}|unable|couldn['’]?t|could not|failed) (?:to )?(?:collect|charge|process|take|debit)\b[^.$₹£€]{0,30}$/i;
const BILLED_WITH_DATE = /\b(?:amt|amount|bill|fee|premium|emi|instal?lment|rent)\b[^.$₹£€]{0,20}$/i;

const REDUCED_TO = /\b(?:reduced|reduces|discount(?:ed)?|lowered|drops?|lower (?:amount|charge|rate))\b[^.$₹£€]{0,50}\b(?:to|of|is)\s*$/i;

const NOTHING_OWED =
  /\b(?:paid in full|fully paid|no (?:balance|payment|amount|money) (?:is )?(?:due|required|owed|owing|needed|outstanding|to pay)|nothing (?:is |else |more |left |further )*(?:due|to pay|owed|owing|outstanding|payable)|(?:isn['’]t|is not|not) a request for payment|(?:balance|amount) (?:due|owed|payable)\W{0,4}(?:nil|none|zero)|account is (?:settled|paid up|clear))\b/gi;
const HYPOTHETICAL = /\b(?:if|unless|until|once|when|or|must be|should be|to be)\b[^.\n]{0,60}$/i;
const RECEIPT =
  /^[ \t]{0,20}(?:(?:official|payment|donation|rent|sales|tax) ){0,3}receipt\b|\b(?:your|this|an?) (?:official |payment |donation )?receipt (?:for|of your)\b|\breceipt (?:no\b|number|#)|\bthank you for your (?:payment|donation|gift)\b|\bpayment (?:was )?(?:successful|confirmed|confirmation)\b|\breceived with thanks\b/im;
const ASKS_FOR_PAYMENT = /\b(?:(?:please|kindly) (?:pay|transfer|remit|clear)|invoice|(?:we['’]ll|we will) charge|payment (?:is )?(?:due|terms)|due date|pay (?:by|within|before))\b/i;

/** Contracts list prices and fees. Only an explicit "amount due" in one is a request to pay. */
const CONTRACTS: DocType[] = ["lease", "employment", "subscription_contract"];

export interface PickContext {
  segs: Segment[];
  docType: DocType;
  /** The document's own date, or today. */
  baseDate: string;
  today: string;
  words: number;
}

export function pickAmountDue(text: string, found: FoundMoney[], ctx: PickContext): FoundMoney | undefined {
  const receipt = RECEIPT.test(text);
  const contract = CONTRACTS.includes(ctx.docType) && ctx.words >= 140;
  const asksForPayment = ASKS_FOR_PAYMENT.test(text) && !receipt;
  let nothingOwed = [...text.matchAll(NOTHING_OWED)].some((m) => !HYPOTHETICAL.test(text.slice(Math.max(0, m.index - 70), m.index)));

  let best: { f: FoundMoney; score: number; date: string } | undefined;
  const consider = (f: FoundMoney, score: number, date = "9999") => {
    const wins =
      !best || score > best.score || (score === best.score && (date < best.date || (date === best.date && f.amount > best.f.amount)));
    if (wins) best = { f, score, date };
  };

  for (let i = 0; i < found.length; i++) {
    const f = found[i];
    const seg = segmentAt(ctx.segs, f.index);
    if (!seg) continue;

    if (isTableRow(text, found, i)) {
      const nextInRow = found[i + 1];
      if (nextInRow && nextInRow.index < seg.end) continue;
      if (f.amount > 0 && !f.negative && lastColumnIsDue(text, seg.start)) consider(f, isLineAboveTotal(text, seg.start) ? PLAIN_TOTAL : STRONG);
      continue;
    }

    const from = i > 0 ? Math.max(seg.start, found[i - 1].index + found[i - 1].raw.length) : seg.start;
    const to = Math.min(seg.end, found[i + 1]?.index ?? seg.end, f.index + f.raw.length + 100);
    let before = text.slice(from, f.index);
    // A figure on its own line belongs to the label on the line above.
    if (from === seg.start && !/\p{L}/u.test(before)) before = labelAbove(text, seg.start) ?? before;
    const near = before.slice(-90);
    const after = text.slice(f.index + f.raw.length, to);

    const stated = (labelledDue(near) || (DUE_WORD_LAST.test(near) && !/\b(?:tax|amounts?|you) (?:already )?owed\W*$/i.test(near))) && !/\bnot (?:owe|due|payable)\b/i.test(near);
    if (stated && /^\W{0,3}(?:in credit|credit\b|cr\b)/i.test(after)) nothingOwed = true;
    if (f.negative || EARLIER.test(near)) continue;
    if (f.amount === 0) {
      if (stated && !MINIMUM.test(near)) nothingOwed = true;
      continue;
    }
    if (LATER_BEFORE.test(near) || LATER_AFTER.test(after) || CLAIMED.test(near)) continue;
    if (SETTLED_AFTER.test(after) || (SETTLED_BEFORE.test(near) && !stated)) continue;

    if (REDUCED_TO.test(near) && discountOpen(text, seg, ctx)) {
      consider(f, STRONG + 20);
      continue;
    }
    if (stated) {
      if (MINIMUM.test(near)) consider(f, PARTIAL);
      else if (/\bpast[- ]due\b|\boverdue\b/i.test(near)) consider(f, STRONG - 15);
      else consider(f, STRONG + (/\b(?:total|net|now|new|full|by patient)\b/i.test(near) ? 5 : 0));
      continue;
    }
    if (MISSED.test(near) && !CONDITIONAL.test(near)) {
      consider(f, STRONG - 15);
      continue;
    }
    if (contract || receipt || PENALTY.test(near)) continue;
    if (RECURRING.test(after)) continue;
    if (PAY_THIS.test(near) && !/\b(?:agree|required?|have) to pay\b/i.test(near)) {
      consider(f, IMPERATIVE);
      continue;
    }
    if (CONDITIONAL.test(near)) continue;
    const dates = findDates(`${after}`, new Date(`${ctx.today}T12:00:00Z`)).map((d) => d.iso);
    const scheduled =
      DUE_AFTER.test(after) ||
      WILL_TAKE_AFTER.test(after) ||
      WILL_TAKE_BEFORE.test(near) ||
      FAILED_TO_TAKE.test(near) ||
      (BILLED_WITH_DATE.test(near) && /\bdue\b/i.test(after));
    if (scheduled) consider(f, SCHEDULED, dates[0]);
    else if (asksForPayment && BARE_TOTAL.test(near)) consider(f, PLAIN_TOTAL);
    else if (asksForPayment && BALANCE_LAST.test(near)) consider(f, PLAIN_TOTAL + 10);
    else if (asksForPayment && BILLED_LAST.test(near)) consider(f, PLAIN_TOTAL - 10);
  }

  // "Paid in full" outranks everything except a table that shows what is owed.
  return nothingOwed ? undefined : best?.f;
}

/** The label has to sit next to the figure. Dot leaders and column gaps do not count as distance. */
function labelledDue(near: string): boolean {
  const all = [...near.matchAll(new RegExp(STATED_DUE.source, "gi"))];
  const m = all.at(-1);
  if (!m) return false;
  const rest = near.slice(m.index + m[0].length).replace(/[.\s·_–-]{2,}/g, " ");
  return rest.length <= 40 && !/\bestimated\b/i.test(rest);
}

/** Three or more amounts on one line with nothing but space between them. */
export function isTableRow(text: string, found: FoundMoney[], i: number): boolean {
  const gapOk = (a: number) => {
    const x = found[a];
    const y = found[a + 1];
    return Boolean(x && y) && /^[^\S\n]*$/.test(text.slice(x.index + x.raw.length, y.index));
  };
  let run = 1;
  for (let k = i; gapOk(k) && run < 3; k++) run++;
  for (let k = i - 1; k >= 0 && gapOk(k) && run < 3; k--) run++;
  return run >= 3;
}

function labelAbove(text: string, lineStart: number): string | undefined {
  const lines = text.slice(Math.max(0, lineStart - 200), lineStart).split("\n");
  lines.pop();
  const line = lines.reverse().find((l) => l.trim());
  return line && line.trim().length <= 80 && !/[$₹£€]\s?\d|\d\.\d{2}\b/.test(line) ? line.trim() : undefined;
}

/** "If you pay within 14 days ... reduced to £35" only helps while the 14 days last. */
function discountOpen(text: string, seg: Segment, ctx: PickContext): boolean {
  const sentence = text.slice(Math.max(0, seg.start - 160), seg.end);
  const rel = findRelativeDeadlines(sentence).at(-1);
  if (rel) return addDays(ctx.baseDate, rel.days) >= ctx.today;
  const by = findDates(sentence, new Date(`${ctx.today}T12:00:00Z`)).at(-1);
  return by ? by.iso >= ctx.today : false;
}
