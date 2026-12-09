import {
  addDays,
  classify,
  evidenceFor,
  findDates,
  findMoney,
  findRates,
  findRelativeDeadlines,
  formatDate,
  formatMoney,
  guessIssuer,
  labelForMoney,
  moneyKind,
  lastColumnIsDue,
  isLineAboveTotal,
  segmentAt,
  segments,
  todayIso,
} from "./extract";
import { detectClauses, detectDuplicateCharges } from "./risks";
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

const DEADLINE_RE =
  /\b(due|by|before|no later than|deadline|expir\w*|must|respond|reply|pay(?:ment)?|appeal|cancel\w*|renew\w*|until|last day|ends?|ending|effective|starts?|begins?|hearing|appointment|submit|file|terminat\w*|move[- ]out|vacate|valid (?:until|through|till)|disconnect\w*|received|quit)\b/i;
const NOT_DEADLINE_RE =
  /\b(date of service|service date|statement date|issue(?:d)? (?:date|on)|print(?:ed)? (?:date|on)|date of birth|dob|born|invoice date|bill date|notice date|billing date|date of notice|posted on|sent on|last payment received|payment received|visit date|admission date|discharge date)\b/i;
const DOC_DATE_RE =
  /\b(statement date|issue(?:d)? (?:date|on)|invoice date|bill date|notice date|date of notice|billing date|^date\b|dated)\b/i;

function deadlineLabel(seg: string): { label: string; severity: Severity } {
  const t = seg.toLowerCase();
  if (/\b(pay (?:rent )?or quit|or (?:to )?vacate|notice to quit)\b/.test(t)) return { label: "Pay or leave by", severity: "high" };
  if (/\b(disconnect\w*|cut off|shut[- ]?off)\b/.test(t)) return { label: "Pay before service is cut off", severity: "high" };
  if (/\b(appeal|hearing)\b/.test(t)) return { label: "Appeal or hearing deadline", severity: "high" };
  if (/\b(respond|reply|response)\b/.test(t)) return { label: "Respond by", severity: "high" };
  if (/\b(collections?|final notice|past due|overdue)\b/.test(t)) return { label: "Pay before collections", severity: "high" };
  if (/\b(pay|payment|amount due|balance due|due date|minimum)\b/.test(t)) return { label: "Payment due", severity: "high" };
  if (/\b(file|submit|return)\b/.test(t)) return { label: "Filing or submission deadline", severity: "high" };
  if (/\b(cancel\w*|opt[- ]out|notice of non-renewal)\b/.test(t)) return { label: "Last day to cancel or opt out", severity: "medium" };
  if (/\b(renew\w*)\b/.test(t)) return { label: "Renews on", severity: "medium" };
  if (/\boffer (?:expires|ends|valid)\b/.test(t)) return { label: "Offer expires", severity: "low" };
  if (/\b(intro\w*|promotional)\b/.test(t)) return { label: "Promotional rate ends", severity: "medium" };
  if (/\b(expir\w*|valid (?:until|through|till)|ends?|ending|terminat\w*)\b/.test(t)) return { label: "Ends or expires", severity: "medium" };
  if (/\b(move[- ]out|vacate)\b/.test(t)) return { label: "Move-out date", severity: "medium" };
  if (/\b(starts?|begins?|effective|commence\w*)\b/.test(t)) return { label: "Starts on", severity: "low" };
  if (/\b(appointment)\b/.test(t)) return { label: "Appointment", severity: "low" };
  return { label: "Important date", severity: "low" };
}

export interface RulesOptions {
  now?: Date;
  redactionCount?: number;
}

export function analyzeWithRules(text: string, opts: RulesOptions = {}): Analysis {
  const now = opts.now ?? new Date();
  const segs = segments(text);
  const docType = classify(text);
  const issuer = guessIssuer(text);
  const isMessage = docType === "message" || text.split(/\s+/).length < 140;

  /* Dates */
  const dates = findDates(text, now);
  let docDate: string | undefined;
  const deadlines: Deadline[] = [];
  for (const d of dates) {
    const seg = segmentAt(segs, d.index);
    if (!seg) continue;
    // The words just before a date say what the date is for.
    const ctx = text.slice(Math.max(seg.start, d.index - 70), Math.min(seg.end, d.index + d.raw.length + 25));
    const before = text.slice(Math.max(seg.start, d.index - 70), d.index);
    if (!docDate && DOC_DATE_RE.test(before || seg.text)) docDate = d.iso;
    // Ledger rows ("11/18/2026  CT scan .... $2,310.00") are history, not deadlines.
    if (d.index - seg.start < 3 && /[$₹€£]\s?\d/.test(seg.text)) continue;
    if (NOT_DEADLINE_RE.test(before) && !/\b(due|pay|respond|appeal)\b/i.test(before)) continue;
    if (!DEADLINE_RE.test(ctx)) continue;
    const { label, severity } = deadlineLabel(before.trim() ? before : ctx);
    if (deadlines.some((x) => x.date === d.iso && x.label === label)) continue;
    deadlines.push({ id: `dl-${deadlines.length}`, date: d.iso, label, severity, evidence: evidenceFor(seg) });
  }
  if (!docDate && dates.length) {
    const first = dates[0];
    const seg = segmentAt(segs, first.index);
    if (seg && !DEADLINE_RE.test(seg.text)) docDate = first.iso;
  }
  const base = docDate ?? todayIso(now);
  const termEnd = [...deadlines].reverse().find((d) => d.label === "Ends or expires");
  // "sixty (60) days' written notice of non-renewal before the end of the term"
  if (termEnd) {
    const noticeRe =
      /\b(?:(\d{1,3})|(thirty|sixty|ninety|fifteen|ten))\s*(?:\((\d{1,3})\)\s*)?(?:calendar\s+)?days?'?\s*(?:prior\s+|advance\s+|written\s+)*notice\b/gi;
    const words: Record<string, number> = { ten: 10, fifteen: 15, thirty: 30, sixty: 60, ninety: 90 };
    let nm: RegExpExecArray | null;
    while ((nm = noticeRe.exec(text))) {
      const seg = segmentAt(segs, nm.index);
      if (!seg || !/\b(renew\w*|non-renewal|cancel\w*|terminat\w*|end of)\b/i.test(seg.text)) continue;
      const days = Number(nm[1] ?? nm[3] ?? words[(nm[2] ?? "").toLowerCase()]);
      if (!days) continue;
      const date = addDays(termEnd.date, -days);
      if (deadlines.some((x) => x.date === date)) continue;
      deadlines.push({
        id: `dl-${deadlines.length}`,
        date,
        label: `Last day to give notice (${days} days before ${formatDate(termEnd.date)})`,
        severity: "high",
        evidence: evidenceFor(seg),
      });
    }
  }
  for (const r of findRelativeDeadlines(text)) {
    const seg = segmentAt(segs, r.index);
    if (!seg || !DEADLINE_RE.test(seg.text)) continue;
    const after = text.slice(r.index + r.raw.length, r.index + r.raw.length + 50);
    const isNotice = /\b(notice|prior|advance)\b/i.test(seg.text) && /\b(cancel\w*|terminat\w*|renew\w*)\b/i.test(seg.text);
    if (isNotice) {
      // "60 days' notice before the end of the term" -> last day to give notice.
      if (termEnd && /\b(end|expir\w*|before)\b/i.test(seg.text)) {
        const date = addDays(termEnd.date, -r.days);
        deadlines.push({
          id: `dl-${deadlines.length}`,
          date,
          label: `Last day to give notice (${r.days} days before ${formatDate(termEnd.date)})`,
          severity: "high",
          evidence: evidenceFor(seg),
        });
      }
      continue;
    }
    // Anchored to something other than the document date ("of account opening"): no fixed date.
    const anchoredElsewhere =
      /^\s*(?:before|prior to|ahead of)\b/i.test(after) ||
      /^\s*(?:of|after|from|following)\s+(?!(?:the |this |your )?(?:(?:date of|receiv\w*|receipt of|service of|delivery of) )?(?:the |this )?(?:notice|letter|statement|bill|document)\b)/i.test(after);
    if (anchoredElsewhere) continue;
    const { label, severity } = deadlineLabel(seg.text);
    const date = addDays(base, r.days);
    if (deadlines.some((x) => x.date === date)) continue;
    deadlines.push({
      id: `dl-${deadlines.length}`,
      date,
      label: `${label} (${r.raw.trim()} of ${docDate ? "the document date" : "today"})`,
      severity,
      evidence: evidenceFor(seg),
    });
  }
  deadlines.sort((a, b) => a.date.localeCompare(b.date));

  /* Money */
  const money: MoneyItem[] = [];
  const found = findMoney(text).slice(0, 40);
  for (const f of found) {
    const seg = segmentAt(segs, f.index);
    if (!seg) continue;
    // Table rows ("MRI  $2,850.00  $0.00  $0.00  $2,850.00") carry several columns;
    // the last column is the one that matters (balance, "you may owe").
    const rowAmounts = found.filter((g) => g.index >= seg.start && g.index < seg.end);
    const isTableRow = rowAmounts.length >= 3;
    if (isTableRow && f !== rowAmounts[rowAmounts.length - 1]) continue;
    const label = isTableRow
      ? labelForMoney(seg, rowAmounts[0].raw)
      : labelForMoney(seg, f.raw);
    const amount = f.negative ? -Math.abs(f.amount) : f.amount;
    // Same sentence, same amount twice ("deductible $1,500. Applied to date $1,500"): keep one.
    // Separate rows with equal amounts stay, because they may be duplicate charges.
    if (money.some((m) => m.evidence.start === seg.start && m.amount === amount && m.currency === f.currency)) continue;
    money.push({
      id: `m-${money.length}`,
      label,
      amount,
      currency: f.currency,
      kind:
        isTableRow && !f.negative && lastColumnIsDue(text, seg.start)
          ? isLineAboveTotal(text, seg.start)
            ? "charge"
            : "due"
          : moneyKind(seg, f),
      evidence: evidenceFor(seg),
    });
  }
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
  const dueItems = money.filter((m) => m.kind === "due" && m.currency !== "%");
  const due = dueItems.length ? dueItems.reduce((a, b) => (b.amount > a.amount ? b : a)) : undefined;

  /* Risks */
  const risks: Risk[] = [...detectDuplicateCharges(text, segs), ...detectClauses(text, segs, docType)];
  const sevRank: Record<Severity, number> = { high: 0, medium: 1, low: 2 };
  risks.sort((a, b) => sevRank[a.severity] - sevRank[b.severity]);

  /* Scam */
  const scam = assessScam(text, segs, { isMessage });

  /* Facts */
  const facts: Fact[] = [{ label: "Type", value: DOC_TYPE_LABELS[docType] }];
  if (issuer) facts.push({ label: "From", value: issuer });
  if (docDate) facts.push({ label: "Dated", value: formatDate(docDate) });
  if (due) facts.push({ label: "Amount due", value: formatMoney(due.amount, due.currency) });
  const today = todayIso(now);
  const upcoming =
    deadlines.find((d) => d.date >= today && d.severity === "high") ?? deadlines.find((d) => d.date >= today) ?? deadlines[0];
  if (upcoming) facts.push({ label: "Next date", value: `${formatDate(upcoming.date)} · ${upcoming.label.replace(/ \(.*\)$/, "")}` });

  /* Actions and questions */
  const actions = buildActions({ docType, deadlines, risks, scam, due });
  const questions = buildQuestions(docType, risks);

  /* Summary */
  const words = text.split(/\s+/).filter(Boolean).length;
  const { summary, bottomLine } = buildSummary({ docType, issuer, due, deadlines: deadlines, risks, scam, upcoming });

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

function buildActions(a: {
  docType: DocType;
  deadlines: Deadline[];
  risks: Risk[];
  scam: Analysis["scam"];
  due?: MoneyItem;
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
  if (has("duplicate_charge")) add("Request an itemized bill and dispute the duplicate charge before paying.", "high");
  for (const d of a.deadlines.filter((d) => d.severity === "high").slice(0, 3)) {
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
  if (!out.length) add("Read the flagged lines, then file this document somewhere you can find it.", "low");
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
  const q = [...(DOC_QUESTIONS[docType] ?? [])];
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
}): { summary: string; bottomLine: string } {
  const typeLabel = DOC_TYPE_LABELS[a.docType].toLowerCase();
  if (a.scam.verdict === "likely_scam") {
    const top = a.scam.signals.slice(0, 3).map((s) => s.title.toLowerCase());
    return {
      summary: `This looks like a scam message. It shows ${a.scam.signals.length} warning signs, including: ${top.join("; ")}. Real banks, tax offices and delivery companies do not ask for codes, gift cards or crypto, and do not threaten you over a text or email.`,
      bottomLine: "Do not reply, click, call, or pay. Check with the organisation directly using contact details you already trust.",
    };
  }
  const parts: string[] = [];
  parts.push(`This is a ${typeLabel}${a.issuer ? ` from ${a.issuer}` : ""}.`);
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
  } else {
    parts.push("Nothing unusual stood out in the terms we check for.");
  }
  if (a.deadlines.length > 1) parts.push(`There are ${a.deadlines.length} dates to keep track of.`);

  let bottomLine: string;
  if (a.risks.some((r) => r.rule === "duplicate_charge")) bottomLine = "Don't pay yet. Ask for an itemized bill and question the duplicate charge first.";
  else if (high.length && a.upcoming) bottomLine = `Act before ${formatDate(a.upcoming.date)}. Read the ${high.length} important flag${high.length === 1 ? "" : "s"} first.`;
  else if (high.length) bottomLine = `Read the ${high.length} important flag${high.length === 1 ? "" : "s"} before you sign or pay.`;
  else if (a.scam.verdict === "be_careful") bottomLine = "Probably real, but verify the sender before you act.";
  else if (a.upcoming) bottomLine = `Nothing alarming. Note ${formatDate(a.upcoming.date)} in your calendar.`;
  else bottomLine = "Nothing alarming found. Keep it for your records.";
  return { summary: parts.join(" "), bottomLine };
}
