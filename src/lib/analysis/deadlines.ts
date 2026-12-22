import type { Deadline, Severity } from "./types";
import {
  addBusinessDays,
  addDays,
  COUNT,
  evidenceFor,
  findDates,
  findRelativeDeadlines,
  formatDate,
  segmentAt,
  todayIso,
  wordsToNumber,
  type FoundDate,
  type Segment,
} from "./extract";

const DEADLINE_RE =
  /\b(due|by|before|no later than|deadline|expir\w*|must|respond|reply|pay(?:ment|able)?|appeal|cancel\w*|renew\w*|until|last day|ends?|ending|effective|starts?|starting|begins?|hearing|appointment|submit|file|terminat\w*|move[- ]out|vacate|valid (?:up to|until|through|till)|disconnect\w*|quit|clos(?:e|es|ing)|reopens?|scheduled|planned|enrol\w*|lapses?|accept|dispute|object|return|transfer|remit|contact|ask|request|write|terms)\b/i;
const NOT_DEADLINE_RE =
  /\b(date of service|service date|statement date|issue(?:d)? (?:date|on)|print(?:ed)? (?:date|on)|date of birth|dob|born|invoice date|bill date|notice date|billing date|date of notice|posted on|sent on|last payment received|payment received|visit date|admission(?: date)?|discharge date|tax year|year (?:that )?ended)\b/i;
/** The words before a date that say it is the document's own date. */
const OWN_DATE_RE =
  /(?:\b(?:statement|notice|issued?|invoice|bill(?:ing)?|letter|agreement|document|print(?:ed)?)(?: closing)? date|\bdate of (?:this |the )?(?:notice|letter|issue|statement|bill|invoice|mailing|agreement|document)|\bissued(?: on)?|\bdated|\bdt\.?|\bdate (?:served|mailed|sent|posted|issued)|\b(?:served|mailed)(?: on)?|\b(?:made|entered into|signed)(?: on| as of)?|^\W*date)\W*$/i;
/** "Date: 12/01/2027" on a letter is when it was written. On an appointment it is still to come. */
const isOwnDate = (d: { iso: string; before: string }, today: string) =>
  OWN_DATE_RE.test(d.before) && !(d.iso > today && /^\W*date\W*$/i.test(d.before));
/** "a contract dated May 2" is about another document. */
const OTHER_DOCUMENT_RE = /\b(?:contract|agreement|order|policy|judgment|deed|will|email|application|your (?:letter|request))\b[^.]{0,20}\bdated\W*$/i;
const PERIOD_RE = /\b(?:period|cycle|usage|covering|between|statement for|bill for|charges for|as of)\b[^.,\n]{0,45}$/i;
const HISTORY_RE = /\b(?:received|paid|ended|on|since|was|were|had|delivered|credited|debited|expired|posted|sent|reviewed|visited|last)\W{0,3}(?:on\W*)?$/i;
const DATE_LABEL_RE = /\b(?:due|date|deadline|by|before|until|expir\w*|valid|appointment|hearing)\b/i;

export function deadlineLabel(seg: string): { label: string; severity: Severity } {
  const t = seg.toLowerCase();
  if (/\b(pay (?:rent )?or (?:quit|vacate)|or (?:to )?(?:vacate|move out)|notice to quit)\b/.test(t)) return { label: "Pay or leave by", severity: "high" };
  if (/\b(disconnect\w*|cut off|shut[- ]?off)\b/.test(t)) return { label: "Pay before service is cut off", severity: "high" };
  if (/\b(appeal|hearing)\b/.test(t)) return { label: "Appeal or hearing deadline", severity: "high" };
  if (/\b(respond|reply|response|tell us|let us know|dispute|object|challenge)\b/.test(t)) return { label: "Respond by", severity: "high" };
  if (/\b(collections?|final notice|past due|overdue)\b/.test(t)) return { label: "Pay before collections", severity: "high" };
  if (/\b(pay|payable|payment|amount due|balance due|due|minimum|remit|transfer the)\b/.test(t)) return { label: "Payment due", severity: "high" };
  if (/\b(file|submit|return|enrol\w*|enrollment|sign (?:and|the)|accept)\b/.test(t)) return { label: "Filing or submission deadline", severity: "high" };
  if (/\b(cancel\w*|opt[- ]out|notice of non-renewal)\b/.test(t)) return { label: "Last day to cancel or opt out", severity: "medium" };
  if (/\b(renew\w*)\b/.test(t)) return { label: "Renews on", severity: "medium" };
  if (/\boffer (?:expires|ends|valid)\b/.test(t)) return { label: "Offer expires", severity: "low" };
  if (/\b(intro\w*|promotional)\b/.test(t)) return { label: "Promotional rate ends", severity: "medium" };
  if (/\b(expir\w*|valid (?:up to|until|through|till)|lapses?|ends?|ending|terminat\w*)\b/.test(t)) return { label: "Ends or expires", severity: "medium" };
  if (/\b(move[- ]out|vacate)\b/.test(t)) return { label: "Move-out date", severity: "medium" };
  if (/\b(starts?|starting|begins?|effective|commence\w*)\b/.test(t)) return { label: "Starts on", severity: "low" };
  if (/\b(appointment)\b/.test(t)) return { label: "Appointment", severity: "low" };
  return { label: "Important date", severity: "low" };
}

interface Placed extends FoundDate {
  seg: Segment;
  /** The words before the date on its line, or the label on the line above when it stands alone. */
  before: string;
  after: string;
  /** Nothing else on the line. */
  alone: boolean;
}

function place(text: string, segs: Segment[], d: FoundDate): Placed | undefined {
  const seg = segmentAt(segs, d.index);
  if (!seg) return undefined;
  const end = d.index + d.raw.length;
  let before = text.slice(Math.max(seg.start, d.index - 70), d.index);
  const after = text.slice(end, Math.min(seg.end, end + 25));
  const alone = !/[\p{L}\d]/u.test(before) && !/[\p{L}\d]/u.test(after);
  if (alone) {
    const above = text.slice(Math.max(0, seg.start - 120), seg.start).split("\n").slice(0, -1).reverse().find((l) => l.trim());
    if (above && above.trim().length <= 60 && DATE_LABEL_RE.test(above) && !/\d{4}/.test(above)) before = `${above.trim()} `;
  }
  return { ...d, seg, before, after, alone };
}

/** The date the document was written: a labelled date first, else a date on a line of its own near the top. */
export function findDocDate(placed: Placed[], today: string): string | undefined {
  const own = placed.find((d) => isOwnDate(d, today) && !OTHER_DOCUMENT_RE.test(d.before));
  if (own) return own.iso;
  return placed.find((d) => d.alone && !d.before.trim() && d.index < 600 && d.iso <= today)?.iso;
}

/** "within 14 days of the date of service": use the date the document labels that way, if it has one. */
function anchorDate(phrase: string, placed: Placed[], docDate: string | undefined): string | undefined {
  const key = /\b(service|invoice|issue|notice|letter|statement|bill|mailing)\b/i.exec(phrase)?.[1];
  if (!key) return docDate;
  const labelled = placed.find((d) => new RegExp(`\\b(?:date of (?:this |the )?${key}|${key}d? date)\\W*$`, "i").test(d.before));
  return labelled?.iso ?? docDate;
}

export function findDeadlines(
  text: string,
  segs: Segment[],
  opts: { now: Date; isMessage: boolean },
): { deadlines: Deadline[]; docDate?: string } {
  const today = todayIso(opts.now);
  const placed = findDates(text, opts.now)
    .map((d) => place(text, segs, d))
    .filter((d): d is Placed => d !== undefined);
  const docDate = findDocDate(placed, today);
  const deadlines: Deadline[] = [];
  const rank: Record<Severity, number> = { high: 0, medium: 1, low: 2 };
  const add = (date: string, label: string, severity: Severity, seg: Segment, onePerDate = false) => {
    if (deadlines.length >= 60) return;
    const same = deadlines.find((x) => x.date === date && (onePerDate || x.label === label));
    if (same && rank[same.severity] <= rank[severity]) return;
    const item: Deadline = { id: same?.id ?? `dl-${deadlines.length}`, date, label, severity, evidence: evidenceFor(seg) };
    if (same) deadlines[deadlines.indexOf(same)] = item;
    else deadlines.push(item);
  };

  for (let i = 0; i < placed.length; i++) {
    const d = placed[i];
    const { before, after, seg } = d;
    // Dates written before the document, and the document's own date, cannot be deadlines.
    if (isOwnDate(d, today) || (docDate && d.iso <= docDate)) continue;
    // Ledger rows ("11/18/2026  CT scan .... $2,310.00") are history. A date still to come is a payment schedule.
    if (d.index - seg.start < 3 && /^\S[^$₹€£]{0,60}[$₹€£]\s?\d/.test(text.slice(d.index, seg.end))) {
      if (d.iso >= today) add(d.iso, "Payment due", "high", seg);
      continue;
    }
    // "Paid 23/12/2026" is done. "Will be debited on 23/12/2026" is not.
    if (/(?<!\bbe )\b(?:paid|credited|debited)\W{0,3}(?:on\W*)?$/i.test(before)) continue;
    // Billing periods and other ranges.
    if (PERIOD_RE.test(before)) continue;
    if (NOT_DEADLINE_RE.test(before) && !/\b(due|pay|respond|appeal|planned)\b/i.test(before)) continue;
    if (d.iso < today && HISTORY_RE.test(before) && !/\b(?:due|expires?|ends?|starts?|begins?)\W{0,3}(?:on\W*)?$/i.test(before)) continue;
    const ctx = before + d.raw + after;
    if (DEADLINE_RE.test(ctx)) {
      const { label, severity } = deadlineLabel(before.trim() ? before : ctx);
      add(d.iso, label, severity, seg);
    } else if (opts.isMessage && d.iso >= today) {
      // A message that names a day still to come is telling the reader about something on that day.
      add(d.iso, deadlineLabel(ctx).label, "low", seg);
    }
  }

  const termEnd = [...deadlines].reverse().find((d) => d.label === "Ends or expires");
  // "sixty (60) days' written notice of non-renewal before the end of the term"
  if (termEnd) {
    const noticeRe = new RegExp(`\\b${COUNT}\\s{1,3}(?:calendar\\s{1,3})?days?['’]?\\s{0,3}(?:(?:prior|advance|written)\\s{1,3}){0,3}notice\\b`, "gi");
    for (const m of text.matchAll(noticeRe)) {
      const seg = segmentAt(segs, m.index);
      if (!seg || !/\b(renew\w*|non-renewal|cancel\w*|terminat\w*|end of)\b/i.test(seg.text)) continue;
      const days = m[1] ? Number(m[1]) : m[3] ? Number(m[3]) : wordsToNumber(m[2]);
      if (!days) continue;
      const date = addDays(termEnd.date, -days);
      if (deadlines.some((x) => x.date === date)) continue;
      add(date, `Last day to give notice (${days} days before ${formatDate(termEnd.date)})`, "high", seg);
    }
  }

  for (const r of findRelativeDeadlines(text)) {
    const seg = segmentAt(segs, r.index);
    if (!seg) continue;
    const before = text.slice(Math.max(seg.start, r.index - 90), r.index);
    const after = text.slice(r.index + r.raw.length, r.index + r.raw.length + 60);
    const isNotice = /\b(notice|prior|advance)\b/i.test(seg.text) && /\b(cancel\w*|terminat\w*|renew\w*)\b/i.test(seg.text);
    if (isNotice) {
      // "60 days' notice before the end of the term" -> last day to give notice.
      if (termEnd && /\b(end|expir\w*|before)\b/i.test(seg.text))
        add(addDays(termEnd.date, -r.days), `Last day to give notice (${r.days} days before ${formatDate(termEnd.date)})`, "high", seg);
      continue;
    }
    // What the sender will do ("we will reply within 10 days") is not the reader's deadline.
    if (/\b(?:we|they)(?:['’]ll| will| aim| try| must| have| may)\b(?:[^.;,]|[.,](?=\d)){0,80}$/i.test(before)) continue;
    // "Report within 10 days if your income goes up" has no date until that happens.
    if (/^\s*(?:if|when|whenever|once|each time)\b/i.test(after) && /\b(?:report|notify|tell|inform)\b/i.test(before)) continue;
    // Counted back from an event, or from something other than this document ("of account opening"): no fixed date.
    if (/^\s*(?:before|prior to|ahead of)\b/i.test(after)) continue;
    const anchor = /^['’]?\s{0,3}(?:of|after|from|following)\s{1,3}([^.,;\n]{0,50})/i.exec(after)?.[1];
    const ownAnchor =
      /^(?:the |this |your )?(?:(?:date|day|postmark)(?: of| on)? |receiv\w* |receipt of |service of |delivery of )?(?:the |this )?(?:date of )?(?:the |this )?(?:notice|letter|statement|bill|document|invoice|issue|mailing|receipt|receiv\w*|service|delivery|today|now|date (?:above|shown|printed))\b/i;
    // "within 30 days of 12 December 2026"
    const named = anchor === undefined ? undefined : placed.find((d) => d.index > r.index && text.slice(r.index + r.raw.length, d.index).trim().split(/\s+/).length <= 1);
    if (anchor !== undefined && !named && !ownAnchor.test(anchor)) continue;
    // Counting from the letter itself is enough to make it a deadline, whatever the verb is.
    if (anchor === undefined && !DEADLINE_RE.test(seg.text)) continue;
    const from = named?.iso ?? (anchor === undefined ? docDate : anchorDate(anchor, placed, docDate)) ?? today;
    let { label, severity } = deadlineLabel(seg.text);
    if (anchor !== undefined && label === "Important date") [label, severity] = ["Respond by", "high"];
    const date = r.business ? addBusinessDays(from, r.days) : addDays(from, r.days);
    add(date, `${label} (${r.raw.trim().toLowerCase()} of ${named ? formatDate(named.iso) : from === today && !docDate ? "today" : "the document date"})`, severity, seg, true);
  }

  deadlines.sort((a, b) => a.date.localeCompare(b.date));
  return { deadlines, docDate };
}
