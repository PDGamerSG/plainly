import type { DocType, Evidence, MoneyItem } from "./types";

export interface Segment {
  text: string;
  start: number;
  end: number;
}

/** A full stop ends a sentence unless it belongs to "Rs. 500", "Mr. Shah", "No. 12" or an initial. */
const SENTENCE_END =
  /(?:[.](?<!\b(?:Rs|No|Nos|Mr|Mrs|Ms|Dr|Prof|St|Ltd|Inc|Pvt|Co|Acct|Ref|Amt|approx|vs|e\.g|i\.e|[A-Z])\.)|[!?])[.!?]{0,20}(?=\s)/g;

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
    let from = 0;
    for (const end of line.matchAll(SENTENCE_END)) {
      const to = end.index + end[0].length;
      pushTrimmed(out, line.slice(from, to), base + from);
      from = to;
    }
    pushTrimmed(out, line.slice(from), base + from);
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
  let lo = 0;
  let hi = segs.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (index < segs[mid].start) hi = mid - 1;
    else if (index >= segs[mid].end) lo = mid + 1;
    else return segs[mid];
  }
  return undefined;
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

const NUMERIC_DATE = /\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})\b/g;
const DAY_FIRST_HINT =
  /[₹£€]|\b(?:Rs\b\.?|INR|GBP|EUR|GST|GSTIN|PAN|IFSC|UPI|Aadhaar|AADHAAR|NACH|EMI|lakhs?|crores?|VAT|HMRC|NHS|DVLA|council tax|sort code|direct debit)\b/;
const MONTH_FIRST_HINT = /\$|\b(?:USD|IRS|SSN|ZIP code|EIN)\b/;

/**
 * Is 05/01/2027 the 5th of January or May 1st? A date in the same document that
 * can only be read one way ("25/12/2026") settles it. Failing that, the currency
 * and the local terms say which country the document comes from.
 */
export function usesDayFirst(text: string): boolean {
  if (/\bdd[/.-]mm\b/i.test(text)) return true;
  if (/\bmm[/.-]dd\b/i.test(text)) return false;
  let dayFirst = 0;
  let monthFirst = 0;
  for (const m of text.matchAll(NUMERIC_DATE)) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (a > 12 && a <= 31 && b <= 12) dayFirst++;
    else if (b > 12 && b <= 31 && a <= 12) monthFirst++;
  }
  if (dayFirst !== monthFirst) return dayFirst > monthFirst;
  return DAY_FIRST_HINT.test(text) && !MONTH_FIRST_HINT.test(text);
}

export function findDates(text: string, ref: Date = new Date()): FoundDate[] {
  const found: FoundDate[] = [];
  const taken = new Uint8Array(text.length + 1);
  const dayFirst = usesDayFirst(text);
  const add = (index: number, raw: string, y: number, m: number, d: number, hasYear: boolean) => {
    if (!valid(y, m, d)) return;
    const end = index + raw.length;
    for (let i = index; i < end; i++) if (taken[i]) return;
    taken.fill(1, index, end);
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
    // 08-Jan-27, 8/Jan/2027
    [
      new RegExp(`\\b(\\d{1,2})[-/]${MONTH_RE}[-/](\\d{4}|\\d{2})\\b`, "gi"),
      (m) => [normYear(m[3]), MONTHS[m[2].toLowerCase().replace(".", "")], Number(m[1]), true],
    ],
    // 03/14/2026, 14/03/2026, 03-14-26, 14.03.2026
    [
      NUMERIC_DATE,
      (m) => {
        const a = Number(m[1]);
        const b = Number(m[2]);
        const y = normYear(m[3]);
        if (a > 12 || (dayFirst && b <= 12)) return [y, b, a, true];
        return [y, a, b, true];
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
  /** Calendar days, or working days when `business` is set. */
  days: number;
  business: boolean;
  index: number;
  raw: string;
}

const UNITS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const TEENS = ["ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
/** A number under 200 written in words: "twenty-one", "forty five", "one hundred eighty". */
export const WORD_NUMBER = `(?:one[ -]hundred(?:[ -](?:and[ -])?)?)?(?:(?:${TENS.join("|")})(?:[ -](?:${UNITS.join("|")}))?|${TEENS.join("|")}|${UNITS.join("|")})|one[ -]hundred`;

export function wordsToNumber(words: string): number | undefined {
  let n = 0;
  for (const w of words.toLowerCase().split(/[ -]+/)) {
    if (w === "hundred") n = (n || 1) * 100;
    else if (UNITS.includes(w)) n += UNITS.indexOf(w) + 1;
    else if (TEENS.includes(w)) n += TEENS.indexOf(w) + 10;
    else if (TENS.includes(w)) n += (TENS.indexOf(w) + 2) * 10;
    else if (w !== "and" && w !== "") return undefined;
  }
  return n || undefined;
}

/** "30", "thirty" or "thirty (30)". Three capture groups: digits, words, digits in brackets. */
export const COUNT = `(?:(\\d{1,3})|(${WORD_NUMBER})(?:\\s{0,3}\\(\\s{0,2}(\\d{1,3})\\s{0,2}\\))?)`;
const SPAN = `${COUNT}\\s{0,3}-?\\s{0,3}(?:(calendar|business|working|banking)\\s{1,3})?(days?|weeks?|months?|hours?|hrs?)\\b`;

/** "within 30 days", "in ten (10) days", "no later than 60 days", "21 days from the date of this letter" */
export function findRelativeDeadlines(text: string): RelativeDeadline[] {
  const patterns = [
    new RegExp(`\\b(?:within|in|no later than|not later than|up to|at least|(?:you|tenants?|borrowers?) (?:will )?(?:only )?have(?: only)?)\\s{1,3}(?:the next\\s{1,3})?${SPAN}`, "gi"),
    new RegExp(`\\b${SPAN}(?=['’]?\\s{1,3}(?:from|after|of)\\s{1,3}(?:the\\s{1,3}|this\\s{1,3}|your\\s{1,3})?(?:date|receipt|receiving|notice|letter|service|invoice|issue)\\b)`, "gi"),
    // Invoice terms: "Payment terms: 14 days", "Terms: net 30 days"
    new RegExp(`\\bterms\\b[^.\\n\\d]{0,20}${SPAN}`, "gi"),
  ];
  const out: RelativeDeadline[] = [];
  for (const re of patterns) {
    for (const m of text.matchAll(re)) {
      let n = m[1] ? Number(m[1]) : m[3] ? Number(m[3]) : wordsToNumber(m[2]);
      if (!n) continue;
      const end = m.index + m[0].length;
      if (out.some((o) => m.index < o.index + o.raw.length && end > o.index)) continue;
      const unit = m[5].toLowerCase();
      if (unit.startsWith("week")) n *= 7;
      else if (unit.startsWith("month")) n *= 30;
      else if (unit.startsWith("h")) n = Math.max(1, Math.round(n / 24));
      out.push({ days: n, business: /business|working|banking/i.test(m[4] ?? ""), index: m.index, raw: m[0] });
      if (out.length >= 60) break;
    }
  }
  return out.sort((a, b) => a.index - b.index);
}

/** Count forward skipping Saturdays and Sundays. Public holidays are not known here. */
export function addBusinessDays(iso: string, days: number): string {
  let date = iso;
  for (let left = days; left > 0; ) {
    date = addDays(date, 1);
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    if (weekday !== 0 && weekday !== 6) left--;
  }
  return date;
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

/** 1,250.00 · 1,20,000 · 1.475,60 · 45 */
const AMOUNT =
  "(?:\\d{1,3}(?:\\.\\d{3}){1,4},\\d{2}|\\d{1,3}(?:,\\d{2,3}){1,5}(?:\\.\\d{1,2})?|\\d{1,12},\\d{2}|\\d{1,12}(?:\\.\\d{1,2})?)(?!\\d)";

function parseAmount(raw: string): number {
  if (/^\d{1,3}(?:\.\d{3})+,\d{2}$/.test(raw)) return Number(raw.replace(/\./g, "").replace(",", "."));
  if (/^\d+,\d{2}$/.test(raw)) return Number(raw.replace(",", "."));
  return Number(raw.replace(/,/g, ""));
}

const SYMBOL = "US\\$|C\\$|A\\$|\\$|₹|€|£|(?<![A-Za-z])(?:Rs\\.?|INR|USD|EUR|GBP|CAD|AUD)";
const SCALE: Record<string, number> = { lakh: 1e5, lac: 1e5, crore: 1e7, million: 1e6, billion: 1e9 };
const CURRENCY_WORD: Record<string, string> = { dollar: "USD", rupee: "INR", euro: "EUR" };

export function findMoney(text: string): FoundMoney[] {
  const out: FoundMoney[] = [];
  const re = new RegExp(
    `(\\(|-|−)?(\\s?)(?:${SYMBOL})(?:\\s|[^\\S\\n]{2,8})?(-)?\\s?(${AMOUNT})(?:\\s?(lakh|lac|crore|million|billion)s?\\b)?(\\))?` +
      `|(?<![\\d.,/-])(${AMOUNT})\\s?(?:(USD|INR|EUR|GBP|CAD|AUD|€)(?![A-Za-z])|(dollar|rupee|euro)s?\\b)`,
    "g",
  );
  for (const m of text.matchAll(re)) {
    if (m[4]) {
      const sym = /US\$|C\$|A\$|\$|₹|€|£|Rs\.?|INR|USD|EUR|GBP|CAD|AUD/.exec(m[0])![0].toLowerCase();
      // "Fee - $50" uses the dash as punctuation. "-$50" and a column that starts "- $50" are negative.
      const dash = m[1] === "-" || m[1] === "−";
      const punctuation = dash && m[2] !== "" && /\S ?$/.test(text.slice(Math.max(0, m.index - 2), m.index));
      out.push({
        amount: parseAmount(m[4]) * (SCALE[m[5]] ?? 1),
        currency: CURRENCY_SYMBOL[sym] ?? "USD",
        // The match can start on the space or line break before the symbol.
        index: m.index + (m[0].length - m[0].trimStart().length),
        raw: m[0].trim(),
        negative: Boolean(m[3]) || (dash && !punctuation),
      });
    } else {
      const currency = m[9] ? CURRENCY_WORD[m[9]] : m[8] === "€" ? "EUR" : m[8];
      out.push({ amount: parseAmount(m[7]), currency, index: m.index, raw: m[0], negative: false });
    }
  }
  const money = out.filter((x) => Number.isFinite(x.amount));
  return [...money, ...findBareAmounts(text, money)].sort((a, b) => a.index - b.index);
}

const COLUMN_CURRENCY = new RegExp(`\\((?:in )?(${SYMBOL})\\)|\\b(?:amounts?|figures|values|prices)(?: are)?(?: shown)? in (${SYMBOL})`);

/**
 * Tables often name the currency once and then print plain figures: "Tuition    900.00".
 * A figure that ends a labelled line counts when the text uses only one currency.
 * Without a column heading for the currency it also needs two decimals.
 */
function findBareAmounts(text: string, money: FoundMoney[]): FoundMoney[] {
  const heading = COLUMN_CURRENCY.exec(text);
  const currencies = new Set(money.map((m) => m.currency));
  if (heading) currencies.add(CURRENCY_SYMBOL[(heading[1] ?? heading[2]).toLowerCase()]);
  if (currencies.size !== 1) return [];
  const [currency] = currencies;
  const figure = heading ? "\\d{1,3}(?:,\\d{2,3}){1,4}(?:\\.\\d{2})?|\\d{1,9}(?:\\.\\d{2})?" : "(?:\\d{1,3}(?:,\\d{2,3}){1,4}|\\d{1,9})\\.\\d{2}";
  const re = new RegExp(`(?<=[\\s:])(\\(|[-−]\\s?)?(${figure})(\\))?(\\s?(?:CR|Cr)\\b)?(?:/-)?\\s*$`);
  const out: FoundMoney[] = [];
  let next = 0;
  for (const line of text.matchAll(/[^\n]+/g)) {
    const end = line.index + line[0].length;
    while (next < money.length && money[next].index < line.index) next++;
    if (next < money.length && money[next].index < end) continue;
    const tail = line[0].slice(-40);
    const m = re.exec(tail);
    if (!m || !/\p{L}{2}/u.test(line[0].slice(0, line[0].length - tail.length + m.index))) continue;
    // "Bill month: Dec 2026" ends in a year, not an amount.
    if (/^(?:19|20)\d\d$/.test(m[2])) continue;
    out.push({ amount: parseAmount(m[2]), currency, index: end - tail.length + m.index, raw: m[0].trim(), negative: Boolean(m[1] || m[4]) });
    if (out.length >= 400) break;
  }
  return out;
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

export const DUE_RE = /\b(you may owe|amount due|balance due|total due|due now|pay this amount|please pay|you owe|minimum (?:payment|amount) due|total amount payable|amount payable|net payable|outstanding balance|new balance|patient responsibility|your responsibility|total balance)\b/i;
const FEE_RE = /\b(fee|penalt(?:y|ies)|late charge|surcharge|fine|interest charge)\b/i;
const CREDIT_RE = /\b(adjustment|payment received|credit(?! (?:limit|card|score|bureau|report|line))|discount|paid by|insurance paid|plan paid|write[- ]off|refund)\b/i;
const LIMIT_RE = /\b(limit|up to|maximum|cap)\b/i;
const CHARGE_RE = /\b(dues|charge|visit|service|scan|panel|test|procedure|room|rent|subscription|plan|premium|usage|consultation|supply|supplies|x-ray|mri|ct|lab)\b/i;

export function labelForMoney(seg: Segment, raw: string): string {
  const at = seg.text.indexOf(raw);
  let label = seg.text.slice(Math.max(0, at - 300), Math.max(0, at)).replace(/^\s*\d{1,4}[/.-]\d{1,2}[/.-]\d{2,4}\s+/, "");
  label = label.replace(/[.·_\-–—:]{2,}/g, " ").replace(/[:\-–—|]+\s*$/, "").replace(/\s+/g, " ").trim();
  if (label.length < 3) label = seg.text.slice(0, 300).replace(raw, "").replace(/[.·_]{2,}/g, " ").replace(/\s+/g, " ").trim();
  if (label.length > 70) label = label.slice(-70).replace(/^\S*\s/, "…");
  return label || "Amount";
}

const DUE_COLUMN_RE =
  /\b(?:you(?:r)? (?:may )?(?:owe|share|cost)|(?:amount|balance|total) (?:due|payable|you owe)|patient (?:responsibility|share|balance)|your responsibility)$/i;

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
    if (/\d\.\d{2}\b/.test(line)) continue;
    // PDF text often loses its column spacing, so look at how the header ends rather than at its gaps.
    const end = DUE_COLUMN_RE.exec(line.trimEnd());
    return end !== null && line.slice(0, end.index).trim().split(/\s{1,20}/).length >= 2;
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

/** What an amount is when it is not the amount to pay. */
export function moneyKind(seg: Segment, f: FoundMoney): MoneyItem["kind"] {
  if (f.negative) return "credit";
  const at = Math.max(0, f.index - seg.start);
  const t = seg.text.slice(Math.max(0, at - 300), at + 300);
  // The bill's other totals (previous balance, minimum payment, late total) are not line items.
  if (DUE_RE.test(t)) return "other";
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
    if (/^(from|subject|to|date|dear|re|premises|tenants?|property|account|address)\b[:\s]/i.test(l)) {
      const from = /^from:\s*(.+)$/i.exec(l);
      if (from) return from[1].replace(/<.*?>/g, "").replace(/\[email\]@/, "").trim().slice(0, 60);
      continue;
    }
    // Masked placeholders ("[PHONE]", "[email]@x.com") and timestamps are not issuers.
    if (/^[\s\[\]A-Za-z@.]*\[[A-Za-z ]+\][\s\[\]A-Za-z@.]*$/.test(l) || /^(today|yesterday)\b/i.test(l)) continue;
    if (/^(?:https?:\/\/|www\.)\S+$/i.test(l)) continue;
    const endsLikeSentence = /[!?]$/.test(l) || (/\.$/.test(l) && !/\b(?:inc|ltd|llc|co|corp|plc|pvt)\.$/i.test(l));
    if (l.length >= 4 && l.length <= 60 && /[A-Za-z]/.test(l) && !/\d{3,}/.test(l) && !endsLikeSentence && !/\b(?:notice (?:to|of)|to quit|final notice|statement of|invoice$|explanation of)\b/i.test(l)) return l;
  }
  return undefined;
}
