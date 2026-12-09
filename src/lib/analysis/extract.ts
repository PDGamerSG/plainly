import type { DocType, Evidence, MoneyItem } from "./types";

export interface Segment {
  text: string;
  start: number;
  end: number;
}

/** Split into lines, then long lines into sentences, keeping offsets. */
export function segments(text: string): Segment[] {
  const out: Segment[] = [];
  const lineRe = /[^\n]+/g;
  let lm: RegExpExecArray | null;
  while ((lm = lineRe.exec(text))) {
    const line = lm[0];
    const base = lm.index;
    if (line.length <= 120) {
      pushTrimmed(out, line, base);
      continue;
    }
    const sentRe = /(?:[^.!?]|[.!?](?=\S))+[.!?]*/g;
    let sm: RegExpExecArray | null;
    while ((sm = sentRe.exec(line))) {
      if (!sm[0]) break;
      pushTrimmed(out, sm[0], base + sm.index);
    }
  }
  return out;
}

function pushTrimmed(out: Segment[], raw: string, start: number) {
  const lead = raw.length - raw.trimStart().length;
  const t = raw.trim();
  if (!t) return;
  out.push({ text: t, start: start + lead, end: start + lead + t.length });
}

export function evidenceFor(seg: Segment, max = 260): Evidence {
  const quote = seg.text.length > max ? seg.text.slice(0, max - 1) + "…" : seg.text;
  return { quote, start: seg.start, end: seg.end };
}

export function segmentAt(segs: Segment[], index: number): Segment | undefined {
  return segs.find((s) => index >= s.start && index < s.end);
}

/* ------------------------------------------------------------------ */
/* Dates                                                               */
/* ------------------------------------------------------------------ */

const MONTHS: Record<string, number> = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
  may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9,
  september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
};
const MONTH_RE =
  "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";

export interface FoundDate {
  iso: string;
  index: number;
  raw: string;
  hasYear: boolean;
}

const pad = (n: number) => String(n).padStart(2, "0");
export const toIso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

function valid(y: number, m: number, d: number): boolean {
  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 1900 || y > 2100) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function normYear(y: string): number {
  const n = Number(y);
  return y.length === 2 ? 2000 + n : n;
}

/** Choose a year for a date written without one: the next occurrence on or after the reference. */
function inferYear(m: number, d: number, ref: Date): number {
  const y = ref.getUTCFullYear();
  const candidate = Date.UTC(y, m - 1, d);
  const refDay = Date.UTC(y, ref.getUTCMonth(), ref.getUTCDate());
  return candidate + 1000 * 60 * 60 * 24 * 60 < refDay ? y + 1 : y;
}

export function findDates(text: string, ref: Date = new Date()): FoundDate[] {
  const found: FoundDate[] = [];
  const taken: [number, number][] = [];
  const add = (index: number, raw: string, y: number, m: number, d: number, hasYear: boolean) => {
    if (!valid(y, m, d)) return;
    const end = index + raw.length;
    if (taken.some(([s, e]) => index < e && end > s)) return;
    taken.push([index, end]);
    found.push({ iso: toIso(y, m, d), index, raw, hasYear });
  };

  const patterns: [RegExp, (m: RegExpExecArray) => [number, number, number, boolean] | null][] = [
    // 2026-03-14
    [/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/g, (m) => [Number(m[1]), Number(m[2]), Number(m[3]), true]],
    // March 14, 2026 / Mar. 14 2026
    [
      new RegExp(`\\b${MONTH_RE}\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b`, "gi"),
      (m) => [Number(m[3]), MONTHS[m[1].toLowerCase().replace(".", "")], Number(m[2]), true],
    ],
    // 14 March 2026 / 14th Mar, 2026
    [
      new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH_RE},?\\s+(\\d{4})\\b`, "gi"),
      (m) => [Number(m[3]), MONTHS[m[2].toLowerCase().replace(".", "")], Number(m[1]), true],
    ],
    // 03/14/2026, 14/03/2026, 03-14-26, 14.03.2026
    [
      /\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})\b/g,
      (m) => {
        const a = Number(m[1]);
        const b = Number(m[2]);
        const y = normYear(m[3]);
        if (a > 12 && b <= 12) return [y, b, a, true]; // DMY
        return [y, a, b, true]; // MDY default
      },
    ],
    // March 14 (no year)
    [
      new RegExp(`\\b${MONTH_RE}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?!,?\\s*\\d{4})(?![:\\d])`, "gi"),
      (m) => {
        const mo = MONTHS[m[1].toLowerCase().replace(".", "")];
        const d = Number(m[2]);
        return [inferYear(mo, d, ref), mo, d, false];
      },
    ],
    // 14 March (no year)
    [
      new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH_RE}\\b(?!,?\\s*\\d{4})`, "gi"),
      (m) => {
        const mo = MONTHS[m[2].toLowerCase().replace(".", "")];
        const d = Number(m[1]);
        return [inferYear(mo, d, ref), mo, d, false];
      },
    ],
  ];

  for (const [re, conv] of patterns) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) {
      const r = conv(m);
      if (r) add(m.index, m[0], r[0], r[1], r[2], r[3]);
    }
  }
  return found.sort((a, b) => a.index - b.index);
}

export interface RelativeDeadline {
  days: number;
  index: number;
  raw: string;
}

const WORD_NUM: Record<string, number> = {
  one: 1, two: 2, three: 3, five: 5, seven: 7, ten: 10, fourteen: 14, fifteen: 15,
  twenty: 20, thirty: 30, sixty: 60, ninety: 90,
};

/** "within 30 days", "in ten (10) days", "no later than 60 days" */
export function findRelativeDeadlines(text: string): RelativeDeadline[] {
  const re =
    /\b(?:within|in|no later than|not later than|up to|at least)\s+(?:([a-z]+)\s*\(?\s*)?(\d{1,3})?\)?\s*(calendar\s+|business\s+|working\s+)?(days?|weeks?|months?|hours?)\b/gi;
  const out: RelativeDeadline[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    let n = m[2] ? Number(m[2]) : m[1] ? WORD_NUM[m[1].toLowerCase()] : undefined;
    if (!n) continue;
    const unit = m[4].toLowerCase();
    if (unit.startsWith("week")) n *= 7;
    else if (unit.startsWith("month")) n *= 30;
    else if (unit.startsWith("hour")) n = Math.max(1, Math.round(n / 24));
    out.push({ days: n, index: m.index, raw: m[0] });
  }
  return out;
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return toIso(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function daysBetween(fromIso: string, toIsoDate: string): number {
  const a = Date.parse(fromIso + "T00:00:00Z");
  const b = Date.parse(toIsoDate + "T00:00:00Z");
  return Math.round((b - a) / 86_400_000);
}

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "2027-01-14" -> "January 14, 2027" */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${MONTH_NAMES[m - 1]} ${d}, ${y}`;
}

export function todayIso(now: Date = new Date()): string {
  return toIso(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/* ------------------------------------------------------------------ */
/* Money                                                               */
/* ------------------------------------------------------------------ */

const CURRENCY_SYMBOL: Record<string, string> = {
  $: "USD", us$: "USD", usd: "USD", "₹": "INR", rs: "INR", "rs.": "INR", inr: "INR",
  "€": "EUR", eur: "EUR", "£": "GBP", gbp: "GBP", "c$": "CAD", cad: "CAD", "a$": "AUD", aud: "AUD",
};

export interface FoundMoney {
  amount: number;
  currency: string;
  index: number;
  raw: string;
  negative: boolean;
}

export function findMoney(text: string): FoundMoney[] {
  const out: FoundMoney[] = [];
  const re =
    /(\(|-|−)?\s?(US\$|C\$|A\$|\$|₹|€|£|Rs\.?|INR|USD|EUR|GBP|CAD|AUD)\s?(-)?\s?(\d{1,3}(?:,\d{2,3})+|\d+)(\.\d{1,2})?(\))?|(\d{1,3}(?:,\d{3})+|\d+)(\.\d{2})\s?(USD|INR|EUR|GBP|CAD|AUD)\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m[2]) {
      const sym = m[2].toLowerCase();
      const amount = Number((m[4] + (m[5] ?? "")).replace(/,/g, ""));
      const negative = Boolean(m[3]) || m[1] === "-" || m[1] === "−";
      out.push({ amount, currency: CURRENCY_SYMBOL[sym] ?? "USD", index: m.index, raw: m[0].trim(), negative });
    } else {
      const amount = Number((m[7] + m[8]).replace(/,/g, ""));
      out.push({ amount, currency: m[9].toUpperCase(), index: m.index, raw: m[0], negative: false });
    }
  }
  return out.filter((x) => Number.isFinite(x.amount));
}

export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

const DUE_RE = /\b(you may owe|amount due|balance due|total due|due now|pay this amount|please pay|you owe|minimum (?:payment|amount) due|total amount payable|amount payable|net payable|outstanding balance|new balance|patient responsibility|your responsibility|total balance)\b/i;
const FEE_RE = /\b(fee|penalt(?:y|ies)|late charge|surcharge|fine|interest charge)\b/i;
const CREDIT_RE = /\b(adjustment|payment received|credit|discount|paid by|insurance paid|plan paid|write[- ]off|refund)\b/i;
const LIMIT_RE = /\b(limit|up to|maximum|cap)\b/i;
const CHARGE_RE = /\b(dues|charge|visit|service|scan|panel|test|procedure|room|rent|subscription|plan|premium|usage|consultation|supply|supplies|x-ray|mri|ct|lab)\b/i;

export function labelForMoney(seg: Segment, raw: string): string {
  let label = (seg.text.split(raw)[0] ?? "").replace(/^\s*\d{1,4}[/.-]\d{1,2}[/.-]\d{2,4}\s+/, "");
  label = label.replace(/[.·_\-–—:]{2,}/g, " ").replace(/[:\-–—|]+\s*$/, "").replace(/\s+/g, " ").trim();
  if (label.length < 3) label = seg.text.replace(raw, "").replace(/[.·_]{2,}/g, " ").replace(/\s+/g, " ").trim();
  if (label.length > 70) label = label.slice(-70).replace(/^\S*\s/, "…");
  return label || "Amount";
}

/**
 * For a table row, the header is the nearest line above the block of rows
 * that holds no amount. When its last column reads "You may owe" (or another
 * amount-due phrase), the row's last amount is what is owed.
 */
export function lastColumnIsDue(text: string, rowStart: number): boolean {
  const before = text.slice(0, rowStart).split("\n");
  before.pop(); // the row itself (its start is the beginning of a line)
  for (let i = before.length - 1; i >= 0 && i >= before.length - 30; i--) {
    const line = before[i];
    if (!line.trim()) return false;
    if (/\d[\d,]*\.\d{2}/.test(line)) continue;
    const cols = line.trim().split(/\s{2,}|\t/);
    return cols.length >= 3 && DUE_RE.test(cols[cols.length - 1]);
  }
  return false;
}

/** True when the row is a line item in a table block that also has its own "Total" row. */
export function isLineAboveTotal(text: string, rowStart: number): boolean {
  const lineEnd = text.indexOf("\n", rowStart);
  const row = text.slice(rowStart, lineEnd === -1 ? undefined : lineEnd);
  if (/^\s*(?:grand\s+)?total\b/i.test(row)) return false;
  const after = text.slice(lineEnd === -1 ? text.length : lineEnd + 1).split("\n");
  for (const line of after) {
    if (!line.trim()) return false;
    if (/^\s*(?:grand\s+)?total\b/i.test(line)) return true;
  }
  return false;
}

export function moneyKind(seg: Segment, f: FoundMoney): MoneyItem["kind"] {
  const t = seg.text;
  if (f.negative) return "credit";
  if (DUE_RE.test(t)) return "due";
  if (FEE_RE.test(t)) return "fee";
  if (CREDIT_RE.test(t)) return "credit";
  if (LIMIT_RE.test(t)) return "limit";
  if (CHARGE_RE.test(t)) return "charge";
  return "other";
}

export interface FoundRate {
  value: number;
  index: number;
  raw: string;
}

export function findRates(text: string): FoundRate[] {
  const out: FoundRate[] = [];
  const re = /(\d{1,2}(?:\.\d{1,3})?)\s?%\s*(?:APR|annual percentage rate|interest|p\.a\.|per annum|a year|variable|fixed)?/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) out.push({ value: Number(m[1]), index: m.index, raw: m[0].trim() });
  return out;
}

/* ------------------------------------------------------------------ */
/* Classification                                                      */
/* ------------------------------------------------------------------ */

const TYPE_KEYWORDS: Record<Exclude<DocType, "other">, RegExp[]> = {
  medical_bill: [/\bpatient\b/i, /\bhospital\b/i, /\bdate of service\b/i, /\bcpt\b/i, /\bclinic\b/i, /\bprovider\b/i, /\bemergency\b/i, /\bstatement of account\b/i, /\blab\b/i],
  insurance: [/\bpolicy\b/i, /\bpremium\b/i, /\bdeductible\b/i, /\bclaim\b/i, /\bexplanation of benefits\b/i, /\bcoverage\b/i, /\binsured\b/i, /\bcopay\b/i],
  lease: [/\blease\b/i, /\blandlord\b/i, /\btenant\b/i, /\bsecurity deposit\b/i, /\bpremises\b/i, /\brent\b/i, /\bsublet\b/i],
  loan_credit: [/\bAPR\b/, /\bannual percentage rate\b/i, /\bloan\b/i, /\bborrower\b/i, /\bcredit card\b/i, /\bminimum payment\b/i, /\bprincipal\b/i, /\binterest rate\b/i, /\bEMI\b/],
  utility_bill: [/\butilit(?:y|ies)\b/i, /\b(?:service|supply) (?:may|will) be (?:disconnected|suspended)\b/i, /\binternet\b/i, /\b(?:wi-?fi|fiber|fibre|cable tv)\b/i, /\b(?:phone|mobile|postpaid) (?:bill|plan)\b/i, /\bequipment rental\b/i, /\bkwh\b/i, /\bunits? consumed\b/i, /\bconsumer (?:no|number|name)\b/i, /\benergy charges?\b/i, /\b(?:electricity|power|water) supply\b/i, /\breconnection\b/i, /\bmeter\b/i, /\belectricity\b/i, /\bwater\b/i, /\bgas\b/i, /\bbilling period\b/i, /\busage\b/i, /\bbroadband\b/i, /\bdata plan\b/i],
  tax_government: [/\btax\b/i, /\bIRS\b/, /\bincome tax\b/i, /\bnotice\b/i, /\bdepartment of\b/i, /\bassessment\b/i, /\bgovernment\b/i, /\bmunicipal\b/i, /\bfiling\b/i, /\bbenefits?\b/i],
  employment: [/\bemployee\b/i, /\bemployer\b/i, /\bsalary\b/i, /\bnon-compete\b/i, /\bprobation\b/i, /\bnotice period\b/i, /\boffer letter\b/i, /\bseverance\b/i],
  subscription_contract: [/\bsubscription\b/i, /\bmembership\b/i, /\bauto[- ]?renew/i, /\bterms of service\b/i, /\bcancel(?:lation)?\b/i, /\bbilling cycle\b/i, /\bagreement\b/i],
  legal_notice: [/\bcollections?\b/i, /\bdebt collector\b/i, /\bcourt\b/i, /\bsummons\b/i, /\bjudgment\b/i, /\bcease and desist\b/i, /\bdispute\b/i, /\bvalidation notice\b/i],
  message: [/\bwhatsapp\b/i, /\bclick\b/i, /\bOTP\b/, /\bKYC\b/, /\bdear customer\b/i, /https?:\/\//i, /\bverify your\b/i, /\breply\b/i, /\bsubject:/i, /\bfrom:/i, /\btext\b/i, /\bunsubscribe\b/i],
};

export function classify(text: string): DocType {
  let best: DocType = "other";
  let bestScore = 0;
  const words = text.split(/\s+/).length;
  for (const [type, res] of Object.entries(TYPE_KEYWORDS) as [Exclude<DocType, "other">, RegExp[]][]) {
    let score = 0;
    for (const re of res) {
      const hits = text.match(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g"));
      if (hits) score += Math.min(hits.length, 4);
    }
    if (type === "message" && words < 180) score *= 1.6;
    if (score > bestScore) {
      bestScore = score;
      best = type;
    }
  }
  return bestScore >= 2 ? best : "other";
}

/** Guess who issued the document: the first short, title-like line. */
export function guessIssuer(text: string): string | undefined {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 6);
  for (const l of lines) {
    if (/^(from|subject|to|date|dear|re)\b[:\s]/i.test(l)) {
      const from = /^from:\s*(.+)$/i.exec(l);
      if (from) return from[1].replace(/<.*?>/g, "").replace(/\[email\]@/, "").trim().slice(0, 60);
      continue;
    }
    // Masked placeholders ("[PHONE]", "[email]@x.com") and timestamps are not issuers.
    if (/^[\s\[\]A-Za-z@.]*\[[A-Za-z ]+\][\s\[\]A-Za-z@.]*$/.test(l) || /^(today|yesterday)\b/i.test(l)) continue;
    if (/^(?:https?:\/\/|www\.)\S+$/i.test(l)) continue;
    const endsLikeSentence = /[!?]$/.test(l) || (/\.$/.test(l) && !/\b(?:inc|ltd|llc|co|corp|plc|pvt)\.$/i.test(l));
    if (l.length >= 4 && l.length <= 60 && /[A-Za-z]/.test(l) && !/\d{3,}/.test(l) && !endsLikeSentence) return l;
  }
  return undefined;
}
