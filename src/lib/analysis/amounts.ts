import type { DocType } from "./types";
import { addDays, findDates, findRelativeDeadlines, isLineAboveTotal, lastColumnIsDue, segmentAt, type FoundMoney, type Segment } from "./extract";

/**
 * Works out which single amount a document asks the reader to pay now.
 *
 * Every amount first gets a role from the words around it. Amounts that apply
 * later (after the due date), partly (the minimum payment), already (previous
 * balance, payments received) or never (a limit, a salary, a price rise) lose to
 * the amount payable now. What is left is ranked by how directly it is asked for:
 * a stated total to pay, a payment that will be taken, a figure that adds up the
 * lines above it, a plain "Total". If nothing is named, the one amount left in a
 * text that asks for payment is the answer.
 */

const STRONG = 100;
const IMPERATIVE = 90;
const NAMED = 70;
const SCHEDULED = 65;
const PARTIAL = 50;
const SUM = 45;
const PLAIN_TOTAL = 40;
const LEFT_OVER = 10;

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
const BALANCE_LAST = /(?<!\b(?:available|avl\.?|account|current|ledger|savings|minimum) )\bbalance(?: of (?:the |your )?(?:tax|fees?|account|charges?|rent|bill|payment|invoice)\b[^$₹£€\d]{0,30})?\W*$/i;
const BILLED_LAST = /(?<!\b(?:loan|maturity|insured|approved|sanctioned|billed|refund) )\b(?:premium|fare|bill|amount|instal?lment)(?: is|:)?\s*$/i;
const PAY_THIS = /(?<!\b(?:gross|net|take-home|base|back|sick|holiday|your) )\b(?:pay|remit|transfer|settle|send us)(?: us)?(?: (?:the|this|a))?(?: (?:total|full|amount|balance|sum|bill|fee))*(?: of)?\s*$/i;
/** "Total", "Total dues", "Total for this quarter", "Total (incl. VAT)". */
const BARE_TOTAL = /(?<!\bsub[- ]?)\btotal\b(?<!subtotal)(?:[ (]{1,2}(?!paid\b)[\w&'’.,-]{1,15}\)?){0,4}\W*$/i;

/** A money word and a state word in the same label, in either order: "charges now outstanding", "remaining fee". */
const MONEY_NOUN = "(?:amount|amt|balance|total|sum|part|share|portion|rest|payment|bill|charges?|fees?|dues|rent|tax|premium|cost|instal?lment|deposit|fine|invoice|contribution|emi|fare|tolls?|tuition)";
const DUE_STATE = "(?:due|owed|owing|payable|outstanding|to pay|to be paid|required|requested|demanded|remaining|unpaid|pending|overdue|left)";
const NAMED_DUE = new RegExp(`\\b(?:${MONEY_NOUN}\\b[^.$₹£€]{0,30}\\b${DUE_STATE}|${DUE_STATE}\\b[^.$₹£€]{0,25}\\b${MONEY_NOUN})\\b[^.$₹£€]{0,15}$`, "i");
/** "Please pay the full bail of": an order to the reader, with up to five words before the figure. */
const PAY_ORDER =
  /(?:^|[.!?:;,]\s|\b(?:please|kindly|must|should|can|may|now|and|or|then|just|need to|needs to|have to)\s)(?:pay|remit|transfer|settle|deposit|send|clear)(?:\s(?!you\b|for\b|by\b|to\b|if\b|after\b)[\w'’-]{1,20}){0,5}\s*$/i;
/** "of which we pay £640": somebody else is paying. */
const OTHERS_PAY = /\b(?:we|they|he|she|it|insurer|insurance|plan|scheme|company|employer|landlord|council)\b(?:['’](?:ll|ve))?(?: \w+){0,2} (?:pay|paid|cover|send|transfer|settle)\w{0,3}\b[^.$₹£€]{0,20}$/i;
/** "making £84 in all", "comes to £96.00" */
const ADDS_UP_BEFORE = /\b(?:mak(?:es|ing)|totall?ing|(?:comes?|adds?|works out|amount(?:s|ing)?)(?: up)? (?:to|at)|bringing (?:\w+ ){1,4}to)(?: a total of)?\s*$/i;
const ADDS_UP_AFTER = /^\W{0,3}(?:in (?:all|total)|altogether|all in)\b/i;
/** "12 monthly payments of", "three equal parts of", "your next payment will be". */
const ONE_OF_SEVERAL =
  /\b(?:parts|instal?lments|(?:re)?payments) of\s*$|\b(?:next|first|monthly|regular|quarterly) (?:\w+ )?(?:(?:re)?payment|bill|instal?lment|premium|collection|debit|contribution)\b[^.$₹£€]{0,20}$/i;

const EARLIER = /\b(?:previous(?:ly)?|prior|opening|last (?:bill|month|month's|statement|invoice|period|year|year's|year’s)|(?:brought|carried) forward|balance forward|already (?:paid|billed)|overpaid|principal)\b/i;
const LATER_BEFORE = /\bafter\b[^$₹£€]{0,40}$|\bif (?:paid|received|not paid) (?:late|after|by the due date)\b/i;
const LATER_AFTER = /^\W{0,3}(?:if (?:paid|received) |when paid |payable )?(?:after|from) (?:the )?(?:due date|\d|[A-Z][a-z]{2})/;
/** The fine doubles to £90, the bill rises to £88: what it becomes if the reader does nothing. */
const GROWS_TO = /\b(?:doubles?|increas\w{1,3}|ris(?:es?|ing)|goes up|going up|go up)\b[^.$₹£€]{0,20}\bto\s*$/i;
/** A change in a price, not a price: "up by £3", "$4 more than last month". */
const CHANGE_BEFORE = /\b(?:up|down|ris\w{1,3}|increas\w{1,3}|decreas\w{1,3}|reduc\w{1,4}|drop\w{0,4}|more|less)\b[^.$₹£€]{0,20}\bby\s*$|\b(?:rise|increase|decrease|reduction|saving|drop) of\s*$/i;
const CHANGE_AFTER = /^\W{0,3}(?:a (?:month|year) )?(?:more|less|higher|lower|cheaper|extra|off|discount|cashback)\b/i;
/** "Once charges reach $10": a line to cross, not a sum to pay. */
const THRESHOLD = /\b(?:reach\w{0,3}|exceed\w{0,3}|over|above|below|under|(?:more|less) than|at least|up to|between)\s*$/i;
/** "£24 each", "£18 per child": the reader's own part of a shared cost. */
const SHARE_AFTER = /^\W{0,3}(?:each\b(?! (?:month|week|year|day))|per (?:person|child|head|pupil|student|family|household|flat|unit)\b|from you\b|(?:is )?your (?:half|share|part)\b)/i;
/** Figures that describe the reader, the cover or the account. Nobody asks for these. */
const NOT_A_PRICE =
  /\b(?:cover(?:age)?|insured|liability|property|dwelling|contents|deductible|excess|limit|line|principal|loan|assessed (?:value|at)|market|valu\w{1,6}|income|salary|wages?|earn\w{0,4}|bonus|gross|net pay|sanctioned|saved?|savings|discount|rebate|allowance|held|refund\w{0,3}|billed|gift|donat\w{1,4}|purchase|spent|spend|worth|points|credit|available|approved|settled|paid|compensation|scholarship|adjustment|allowed|rate|cap|pay you)\b[^.$₹£€]{0,25}$/i;
const CREDIT_LINE = /\b(?:credit|discount|rebate|paid|payments?|received|adjustments?|scholarship|waiver|refund|subsidy|deposit|advance|concession|less|TDS|with(?:holding|held))\b/i;
const MINIMUM = /\bmin(?:imum|\.)?\b/i;
const CONDITIONAL = /\b(?:if|unless|further|future|up to|would|could|estimated|for example|e\.g\.|avoid|save|instead of|limit|credit (?:line|limit)|deductible|maximum)\b/i;
const PENALTY = /\b(?:late|returned|re-?connection|bounce|cancell?ation|termination|joining|overdue|dishonou?r)\b[^.$₹£€]{0,30}\b(?:fee|charge|fine|penalty|surcharge)s?\b/i;
const RECURRING = /^\W{0,4}(?:a|an|per|each|every)\s?(?:month|mo|week|fortnight|quarter|year|yr|day|annum|hour|unit)\b/i;
const SETTLED_BEFORE = /\b(?:paid|received|credited|debited|refund(?:ed)?|reimbursed|deposited|sent you|we(?:'ve| have) sent|waive)\b[^.$₹£€]{0,28}$/i;
const SETTLED_AFTER = /^\W{0,3}(?:(?:was|has been|have been|is|were)\s)?(?:already )?(?:paid(?! (?:by|before|on or before|no later than|within) (?:\d|the\b|\p{Lu}))|received|debited|credited|refunded|deducted from your refund|in credit|credit\b|cr\b)/iu;
/** Someone says the reader owes this. A claim in a dispute is not a bill. */
const CLAIMED = /\b(?:plaintiff|claimant|petitioner)\b[^.]{0,60}\b(?:says?|claims?|alleges?|states?|seeks?|demands?)\b[^.]{0,60}$/i;

const DUE_AFTER =
  /^[^.$₹£€]{0,60}\b(?:is|are|falls|now|remains?|must be|should be|needs? to be|has to be|to be) (?:now |still )?(?:due|payable|owed|needed|required|outstanding|overdue|unpaid|paid|in arrears)\b|^\W{0,4}(?:now |still )?(?:due|payable(?! in (?:\w+ ){1,4}(?:parts|instal?lments|payments)\b)|in arrears|outstanding|overdue|unpaid|left to pay|to pay)\b/i;
/** "£180 (by 7 January 2027)" */
const DATED_AFTER = /^\W{0,4}(?:by|before|on or before|due(?: on| by)?)\s{1,2}(?:the )?(?:\d|\p{Lu})/u;
const WILL_TAKE_AFTER = /^[^.$₹£€]{0,60}\bwill be (?:presented|debited|charged|collected|deducted|taken|billed|withdrawn)\b/i;
const WILL_TAKE_BEFORE = /\b(?:will|we'll|we’ll|going to|shall) (?:automatically )?(?:be )?(?:charged?|collect(?:ed)?|debit(?:ed)?|take|taken|bill(?:ed)?|renew(?: at| for)?|deduct(?:ed)?)\b[^.$₹£€]{0,20}$/i;
const FAILED_TO_TAKE = /\b(?:tried|trying|attempt\w{0,3}|unable|couldn['’]?t|could not|failed) (?:to )?(?:collect|charge|process|take|debit)\b[^.$₹£€]{0,30}$/i;
const BILLED_WITH_DATE = /\b(?:amt|amount|bill|fee|premium|emi|instal?lment|rent)\b[^.$₹£€]{0,20}$/i;

const REDUCED_TO = /\b(?:reduced|reduces|discount(?:ed)?|lowered|drops?|lower (?:amount|charge|rate))\b[^.$₹£€]{0,50}\b(?:to|of|is)\s*$/i;

const NOTHING_OWED =
  /\b(?:paid in full|fully paid|no (?:balance|payment|amount|money) (?:is )?(?:due|required|owed|owing|needed|outstanding|to pay)|nothing (?:is |else |more |left |further )*(?:due|to pay|owed|owing|outstanding|payable)|(?:isn['’]t|is not|not) a request for payment|balance\b[^.\n]{0,40}\b(?:written off|forgiven|waived|cancelled)|(?:balance|amount) (?:due|owed|payable)\W{0,4}(?:nil|none|zero)|account is (?:settled|paid up|clear))\b/gi;
const HYPOTHETICAL = /\b(?:if|unless|until|once|when|or|must be|should be|to be)\b[^.\n]{0,60}$/i;
const RECEIPT =
  /^[ \t]{0,20}(?:(?:official|payment|donation|rent|sales|tax) ){0,3}receipt\b|\b(?:your|this|an?) (?:official |payment |donation )?receipt (?:for|of your)\b|\breceipt (?:no\b|number|#)|\bthank you for your (?:payment|donation|gift)\b|\bpayment (?:was )?(?:successful|confirmed|confirmation)\b|\breceived with thanks\b|(?<!\bbe )\bpaid (?:by|with|via|using) (?:visa|mastercard|amex|card|cash|upi|cheque|check|debit|credit)\b/im;
const ASKS_FOR_PAYMENT = /\b(?:(?:please|kindly|must|need to|should) (?:\w+ )?(?:pay|transfer|remit|clear|settle|deposit)|payable (?:by|on|within|before|in)|to be paid (?:by|on|before|in)|payment (?:must|should|needs)|we(?:['’]ll| will) (?:\w+ )?(?:charge|collect|take|bill|debit)|invoice|payment (?:is )?(?:due|terms|date)|(?:due|last) date|due (?:by|on|before)|overdue|pay (?:by|within|before|on|online|or))\b/i;

/** Looser signs that the reader has something to pay. Only used once no amount is named. */
const READER_PAYS =
  /\b(?:pay|payable|paying|repayments?|payments? (?:by|on|before|is|was|are|must|should|will|due|plan|slip|has|did)|(?:your|our|first|next|monthly|of|full|this|make|arrange) (?:\w+ )?payments?|instal?lments?|(?:charge|fee|fine|cost|bill) (?:is|for)|(?:we|i) (?:ask for|require|need)|(?:to be|not been|not yet|needs? to be|must be) (?:paid|settled|cleared)|paid by|due|owe[ds]?|owing|overdue|arrears|remit|deposit the|renew(?:al|ed|s)?|settle|direct debit|bank transfer|venmo|zelle|paypal|(?:receive|reach(?:ed)?|with) (?:it|this|us|the balance|(?:your |the )?payment)|needed|from you|be with (?:me|us)|send (?:it|me|us|your (?:share|half)))\b/i;
/** Texts that name prices without asking for them: quotes, payslips, loan offers, order updates, alerts about money already spent. */
const NOT_A_DEMAND =
  /\b(?:no action (?:is )?(?:needed|required)|estimate|quotation|quote|loan offer|borrow|fixed deposit|matur(?:es|ity)|pay (?:award|rise)|payslip|pay ?stub|salary|wages?|offer of employment|jur(?:y|ors?)|donat(?:e|ion)|if you are able to give|(?:order|booking) (?:\S+ )?(?:has |is |was |been ){0,2}(?:confirmed|shipped|dispatched|placed|delivered)|loan (?:has been |is )?(?:sanctioned|approved)|(?:purchase|transaction|withdrawal) of|(?:debited|withdrawn|spent|credited) (?:from|at|on|to)|a\/c)\b/i;
/** A bank statement ends in the reader's own money. */
const BANK_STATEMENT = /\bmoney (?:in|out)\b|\bwithdrawals?\b|\binterest (?:earned|added|paid to you)\b/i;
/** Money coming the other way. */
const REFUND_TO_READER =
  /\b(?:(?:you (?:are|will be)|you['’]re) (?:due|owed|entitled to|getting|receiving) (?:a |an )?(?:tax )?(?:refund|rebate)|refund (?:amount|due|payable|approved|of)|we (?:will|have|owe|are)(?: now)? ?(?:pay|sen[dt]|refund(?:ed|ing)?|credit(?:ed)?|return(?:ed|ing)?|paid|paying|sending)? you\b|we(?:['’]ll|['’]ve) (?:pay|sen[dt]|refund(?:ed)?|credit(?:ed)?|return(?:ed)?|paid) you\b|(?:returned|refunded|credited|payable|paid) (?:back )?to you\b|processed your (?:return|refund)|get (?:it|this|your deposit) back|back (?:on|to|in|into) your (?:original |bank )?(?:payment method|account|card))/gi;

/** Contracts list prices and fees. Only an explicit "amount due" in one is a request to pay. */
const CONTRACTS: DocType[] = ["lease", "employment", "subscription_contract"];
const CONTRACT_TITLE = /^[^\n.]{0,60}\b(?:agreement|contract|terms (?:of|and))\b/i;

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
  const contract = CONTRACTS.includes(ctx.docType) && (ctx.words >= 140 || CONTRACT_TITLE.test(text.trimStart()));
  const asksForPayment = !receipt && (ASKS_FOR_PAYMENT.test(text) || (READER_PAYS.test(text) && !NOT_A_DEMAND.test(text)));
  const says = (re: RegExp) => [...text.matchAll(re)].some((m) => !HYPOTHETICAL.test(text.slice(Math.max(0, m.index - 70), m.index)));
  let nothingOwed = says(NOTHING_OWED) || (!ASKS_FOR_PAYMENT.test(text) && (BANK_STATEMENT.test(text) || says(REFUND_TO_READER)));
  const sums = sumLines(text, found);
  const leftOver: FoundMoney[] = [];
  const latePool: FoundMoney[] = [];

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
    // Without the dot leaders, colon or verb that join a label to its figure.
    const label = near.replace(/[\s.·_:…=|~–—-]{1,60}$/, "").replace(/\s(?:of|is|are|comes to|stands at|at|will be)$/i, "");
    const after = text.slice(f.index + f.raw.length, to);

    const stated = (labelledDue(near) || (DUE_WORD_LAST.test(near) && !/\b(?:tax|amounts?|you) (?:already )?owed\W*$/i.test(near))) && !/\bnot (?:owe|due|payable)\b|\b(?:agree[sd]?|shall|required|have) to pay\W*$/i.test(near);
    if (stated && /^\W{0,3}(?:in credit|credit\b|cr\b)/i.test(after)) nothingOwed = true;
    if (f.negative || EARLIER.test(near)) continue;
    if (f.amount === 0) {
      if (stated && !MINIMUM.test(near)) nothingOwed = true;
      continue;
    }
    if (/^\W{0,3}to\s*$/.test(before) && i > 0) continue; // "from $1,450 to $1,525" is a change
    if (THRESHOLD.test(near) || GROWS_TO.test(near) || CHANGE_BEFORE.test(near) || CHANGE_AFTER.test(after)) continue;
    if (LATER_BEFORE.test(near) || LATER_AFTER.test(after) || CLAIMED.test(near)) continue;
    if (SETTLED_AFTER.test(after) || (SETTLED_BEFORE.test(near) && !stated)) continue;

    if (REDUCED_TO.test(near) && discountOpen(text, seg, ctx)) {
      consider(f, STRONG + 20);
      continue;
    }
    if (stated) {
      if (MINIMUM.test(near)) consider(f, PARTIAL);
      // The closing balance of a savings or pension account is the reader's own money.
      else if (/\b(?:new|statement|closing|total) balance\W*$/i.test(label) && !asksForPayment) continue;
      // On a loan this is what is left after the next payment, not what is due with it.
      else if (/\bremaining balance\W*$/i.test(label)) consider(f, NAMED - 15);
      else if (/\bpast[- ]due\b|\boverdue\b/i.test(near)) consider(f, STRONG - 15);
      else consider(f, STRONG + (/\b(?:total|net|now|new|full|by patient)\b/i.test(near) ? 5 : 0));
      continue;
    }
    if (MISSED.test(near) && !CONDITIONAL.test(near)) {
      consider(f, STRONG - 15);
      continue;
    }
    if (contract || receipt) continue;
    if (PENALTY.test(near)) {
      // "Overdue charges so far: $6.50" is owed. "A late fee of $35 applies" is a warning.
      if (!/\b(?:an?|any|each|the|may|will)\b/i.test(label)) latePool.push(f);
      continue;
    }
    if (RECURRING.test(after) || /\bfrom\s*$/i.test(near)) continue;
    if (PAY_THIS.test(near) && !OTHERS_PAY.test(near) && !/\b(?:agree|required?|have) to pay\b/i.test(near)) {
      consider(f, IMPERATIVE);
      continue;
    }
    if (CONDITIONAL.test(near) || OTHERS_PAY.test(near)) continue;
    if (PAY_ORDER.test(label)) {
      consider(f, IMPERATIVE);
      continue;
    }
    const line = sentenceAt(text, seg, f.index);
    // A row that starts with a date still to come is one line of a payment schedule.
    const rowDate = findDates(line.slice(0, 40), new Date(`${ctx.today}T12:00:00Z`))[0];
    if (asksForPayment && rowDate?.index === 0 && rowDate.iso >= ctx.today) {
      consider(f, SCHEDULED, rowDate.iso);
      continue;
    }
    const price = !NOT_A_PRICE.test(near) && !f.raw.startsWith("(");
    const dates = findDates(`${after}`, new Date(`${ctx.today}T12:00:00Z`)).map((d) => d.iso);
    const scheduled =
      DUE_AFTER.test(after) ||
      (price && dates.length > 0 && DATED_AFTER.test(after)) ||
      WILL_TAKE_AFTER.test(after) ||
      WILL_TAKE_BEFORE.test(near) ||
      FAILED_TO_TAKE.test(near) ||
      (BILLED_WITH_DATE.test(near) && /\bdue\b/i.test(after));
    if (price && NAMED_DUE.test(label)) consider(f, NAMED);
    else if (scheduled) consider(f, SCHEDULED, dates[0]);
    else if (asksForPayment && price && ONE_OF_SEVERAL.test(near)) consider(f, SCHEDULED - 5, dates[0]);
    else if (asksForPayment && BALANCE_LAST.test(label)) consider(f, PLAIN_TOTAL + 10);
    else if (asksForPayment && price && sums.has(f)) consider(f, SUM);
    else if (asksForPayment && ((price && BARE_TOTAL.test(label)) || ADDS_UP_BEFORE.test(near) || ADDS_UP_AFTER.test(after))) consider(f, PLAIN_TOTAL);
    else if (asksForPayment && BILLED_LAST.test(label)) consider(f, PLAIN_TOTAL - 10);
    else if (price) leftOver.push(f);
  }

  if (!best && asksForPayment && !contract && !NOT_A_DEMAND.test(text)) {
    const only = pickLeftOver(text, leftOver.length ? leftOver : latePool, ctx);
    if (only) consider(only, LEFT_OVER);
  }

  // "Paid in full" outranks everything except a table that shows what is owed.
  return nothingOwed ? undefined : best?.f;
}

/**
 * With every other role ruled out, a single amount is the one to pay. Several are
 * told apart by their own sentence: the one that talks about paying, names a date or gives a share.
 */
function pickLeftOver(text: string, pool: FoundMoney[], ctx: PickContext): FoundMoney | undefined {
  if (new Set(pool.map((f) => f.amount)).size <= 1) return pool[0];
  const ranked = pool
    .map((f) => {
      const sentence = sentenceAt(text, segmentAt(ctx.segs, f.index)!, f.index);
      const dated = findDates(sentence, new Date(`${ctx.today}T12:00:00Z`)).some((d) => d.iso >= ctx.today);
      return { f, score: (READER_PAYS.test(sentence) ? 1 : 0) + (dated ? 1 : 0) + (SHARE_AFTER.test(text.slice(f.index + f.raw.length, f.index + f.raw.length + 30)) ? 1 : 0) };
    })
    .sort((a, b) => b.score - a.score);
  return ranked[0].score > ranked[1].score ? ranked[0].f : undefined;
}

/** The sentence around an amount. "Rs. 500" does not end one, because a digit follows the full stop. */
function sentenceAt(text: string, seg: Segment, index: number): string {
  const from = Math.max(seg.start, index - 300);
  const before = text.slice(from, index);
  const cut = Math.max(-1, ...[...before.matchAll(/[.!?]\s+(?=\p{Lu})/gu)].map((m) => m.index + m[0].length - 1));
  const after = text.slice(index, Math.min(seg.end, index + 300));
  const end = after.search(/[.!?]\s+\p{Lu}/u);
  return before.slice(cut + 1) + (end === -1 ? after : after.slice(0, end));
}

/** Amounts at the end of a line that equal two or more lines just above them, with credits taken off. */
function sumLines(text: string, found: FoundMoney[]): Set<FoundMoney> {
  const out = new Set<FoundMoney>();
  const rows: { f: FoundMoney; signed: number }[] = [];
  for (const f of found) {
    const lineStart = text.lastIndexOf("\n", f.index) + 1;
    const end = f.index + f.raw.length;
    if (!/^[^\S\n]*(?:\/-)?[^\S\n]*(?:\n|$)/.test(text.slice(end, end + 20)) || f.index - lineStart > 160) continue;
    let sum = 0;
    for (let k = rows.length - 1; k >= 0 && k >= rows.length - 40; k--) {
      if (rows[k].f.currency !== f.currency) break;
      sum += rows[k].signed;
      if (k <= rows.length - 2 && f.amount > 0 && Math.abs(sum - f.amount) < 0.005) out.add(f);
    }
    const credit = f.negative || f.raw.startsWith("(") || CREDIT_LINE.test(text.slice(lineStart, f.index));
    rows.push({ f, signed: credit ? -f.amount : f.amount });
  }
  return out;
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
