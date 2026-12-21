/**
 * On-device PII masking. Runs before any text leaves the browser.
 *
 * Masks are readable ("[CARD ••••4242]") so the summary still makes sense,
 * and they keep only what a person needs to recognise their own record.
 * Email domains and URLs are kept on purpose: they are the main evidence for
 * phishing detection and are not personal.
 */

export type RedactionType =
  | "email"
  | "phone"
  | "card"
  | "ssn"
  | "aadhaar"
  | "pan"
  | "iban"
  | "account"
  | "passport"
  | "upi"
  | "dob"
  | "name"
  | "address";

export interface Redaction {
  type: RedactionType;
  original: string;
  replacement: string;
}

export interface RedactionResult {
  text: string;
  redactions: Redaction[];
}

export const REDACTION_LABELS: Record<RedactionType, string> = {
  email: "Email address",
  phone: "Phone number",
  card: "Card number",
  ssn: "Social Security number",
  aadhaar: "Aadhaar number",
  pan: "PAN",
  iban: "IBAN",
  account: "Account or ID number",
  passport: "Passport number",
  upi: "UPI ID",
  dob: "Date of birth",
  name: "Personal name",
  address: "Street address",
};

const VD = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 2, 3, 4, 0, 6, 7, 8, 9, 5], [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7], [4, 0, 1, 2, 3, 9, 5, 6, 7, 8], [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2], [7, 6, 5, 9, 8, 2, 1, 0, 4, 3], [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];
const VP = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 5, 7, 6, 2, 8, 3, 0, 9, 4], [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7], [9, 4, 5, 3, 1, 2, 6, 8, 7, 0], [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5], [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

/** Verhoeff checksum, used by Aadhaar numbers. */
export function verhoeffValid(digits: string): boolean {
  let c = 0;
  const rev = digits.split("").reverse();
  for (let i = 0; i < rev.length; i++) c = VD[c][VP[i % 8][Number(rev[i])]];
  return c === 0;
}

export function luhnValid(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (d < 0 || d > 9) return false;
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return digits.length >= 13 && sum % 10 === 0;
}

const last = (s: string, n: number) => s.replace(/[^A-Za-z0-9]/g, "").slice(-n);

interface Rule {
  type: RedactionType;
  re: RegExp;
  /** Return null to leave the match unchanged. */
  mask: (m: RegExpExecArray) => string | null;
}

/*
 * Every repeat below is bounded. The text can be 60,000 characters of anything,
 * and an open-ended repeat that has to back up can take minutes on "a.a.a.a.".
 */

const CAP_WORD = "(?:\\p{Lu}['’])?\\p{Lu}\\p{Ll}{1,30}(?:[-'’]?\\p{Lu}\\p{Ll}{1,30}){0,2}";
/** "Maria", "O'Brien", "McDonald", or "MARIA" on forms filled in capitals. */
const NAME_WORD = `(?:${CAP_WORD}|\\p{Lu}{2,30}(?:[-'’]\\p{Lu}{2,30})?)(?![\\p{L}\\d])`;
const INITIAL = "(?!I\\b)\\p{Lu}(?:\\.|(?![\\p{L}\\d'’]))";
const TITLE = "(?:Mr|Mrs|Ms|Miss|Mx|Dr|Prof|Smt|Shri|Sri|Kumari)\\b\\.?";
const NAME = `(?!${TITLE})(?:${INITIAL}[ \\t]{0,3}){0,3}${NAME_WORD}(?:[ \\t]{1,3}(?:${NAME_WORD}|${INITIAL})){0,3}`;
const LABELS =
  "(?:Patient|Consumer|Customer|Account holder|Applicant|Insured|Borrower|Employee|Member|Subscriber|Tenant|Taxpayer|Full|Policyholder|Policy holder|Beneficiary)(?:'s)? [Nn]ame|" +
  "Name|Patient|Tenants?|Borrower|Insured|Guarantor|Employee|Member|Taxpayer|Account holder|Policyholder|Policy holder|Applicant|Defendant|Client|Customer|Bill to|Attn|Attention|To";
/** Labels as written, in capitals and in lower case. */
const NAME_LABEL = `${LABELS}|${LABELS.toUpperCase()}|${LABELS.toLowerCase()}`;

/** Words that follow a label or a greeting without being part of a name. */
const NOT_NAME = new Set(
  ("account accounts address admission age agreement all amount and apartment applicant balance bank bill billing board borrower branch business care case " +
    "apt charges claim client clinic colleague committee company consumer contact council customer customers date dear department dept director dob document due " +
    "email employee enrollment everyone family finance financial friend from group guest hiring homeowner homeowners hospital hr human id inc information insurance insured invoice " +
    "ip landlord lanka limited llc llp loan ltd madam maam management manager member members mobile name neighbor neighbour no notice number occupant occupants office " +
    "officer owner parent parents parking passport patient patients payment payroll period phone plan plc policy policyholder property provider pvt recruiter re ref reference resident residents " +
    "resources sales school security service services sir sirs society statement street student subject suite subscriber support tax taxpayer team tenant tenants the to total uhid unit university user " +
    "valued your mum mom mommy mummy dad daddy papa gran nan nana grandma grandpa granddad son sis bro there").split(" "),
);

/** Cut a run of capitalised words at the first one that belongs to the form, not the person. */
function trimName(run: string): string {
  let end = 0;
  for (const w of run.matchAll(/\S+/g)) {
    if (NOT_NAME.has(w[0].toLowerCase().replace(/[^\p{L}]/gu, ""))) break;
    end = w.index + w[0].length;
  }
  return run.slice(0, end);
}

const DATE_LIKE =
  "(?:\\d{1,4}[/. -]\\d{1,2}[/. -]\\d{1,4}|\\d{1,2}(?:st|nd|rd|th)?[ -][A-Za-z]{3,9}\\.?,?[ -]\\d{2,4}|[A-Za-z]{3,9}\\.?[ ]\\d{1,2}(?:st|nd|rd|th)?,?[ ]\\d{2,4})";

const STREET =
  "Street|St|Avenue|Ave|Road|Rd|Lane|Ln|Drive|Dr|Boulevard|Blvd|Court|Ct|Way|Place|Pl|Terrace|Circle|Cir|Close|Crescent|Gardens|Grove|Mews|Parkway|Pkwy|Highway|Hwy|" +
  "Marg|Nagar|Colony|Layout|Chowk|Gali|Salai|Enclave|Vihar|Cross|Main";

const RULES: Rule[] = [
  {
    type: "email",
    // The local part is capped at 64 characters, the longest the standard allows.
    re: /[A-Za-z0-9._%+-]{1,64}@((?:[A-Za-z0-9-]{1,63}\.){1,8}[A-Za-z]{2,24})\b/g,
    mask: (m) => `[email]@${m[1]}`,
  },
  {
    // "name@okaxis". The part after @ has no dot, which is what separates it from an email address.
    type: "upi",
    re: /(?<![\w.-])[A-Za-z0-9][\w.-]{1,63}@([A-Za-z][A-Za-z0-9]{1,30})\b(?![.-]?[A-Za-z0-9])/g,
    mask: (m) => `[UPI ID]@${m[1]}`,
  },
  {
    type: "dob",
    re: new RegExp(`\\b((?:date of birth|birth ?date|d\\.?o\\.?b\\b\\.?|born(?: on)?)[ \\t]{0,5}[:\\-]?\\s{0,5})${DATE_LIKE}(?![\\d/])`, "gi"),
    mask: (m) => `${m[1]}[DOB]`,
  },
  {
    type: "passport",
    re: /\b(passport[ \t]{0,3}(?:no\b\.?|number|num\b|#)?[ \t]{0,3}[:#]?[ \t]{0,3})(?=[A-Z0-9]{0,8}\d{4})[A-Z]{0,2}\d{5,9}[A-Z]?\b/gi,
    mask: (m) => `${m[1]}[PASSPORT]`,
  },
  {
    type: "iban",
    re: /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,3})?\b/g,
    mask: (m) => `[IBAN ••••${last(m[0], 4)}]`,
  },
  {
    type: "card",
    re: /\b(?:\d[ -]?){12,18}\d\b/g,
    mask: (m) => {
      const digits = m[0].replace(/\D/g, "");
      return luhnValid(digits) ? `[CARD ••••${digits.slice(-4)}]` : null;
    },
  },
  {
    type: "ssn",
    re: /(?<![\d-])(?!000|666|9\d\d)\d{3}([- ])(?!00)\d{2}\1(?!0000)\d{4}(?![\d-])/g,
    mask: () => "[SSN]",
  },
  {
    // Without separators, nine digits are only an SSN when the text says so.
    type: "ssn",
    re: /\b((?:SSN|social security(?: number| no\b\.?| #)?)[ \t]{0,3}(?:is|:|#|-)?[ \t]{0,3})\d{3}[ -]?\d{2}[ -]?\d{4}\b/gi,
    mask: (m) => `${m[1]}[SSN]`,
  },
  {
    type: "aadhaar",
    re: /(?<!\d\s?)\b[2-9]\d{3}\s?\d{4}\s?\d{4}\b(?!\s?\d)/g,
    mask: (m) => (verhoeffValid(m[0].replace(/\s/g, "")) ? `[AADHAAR ••••${last(m[0], 4)}]` : null),
  },
  {
    type: "pan",
    re: /\b[A-Z]{3}[PCHABGJLFT][A-Z]\d{4}[A-Z]\b/g,
    mask: () => "[PAN]",
  },
  {
    // Account numbers printed in groups: "Account number: 1234 5678 9012".
    type: "account",
    re: /\b((?:account|acct|a\/c|member|policy|patient|customer|subscriber|loan|consumer|mrn|medical record|nhs)[ \t]{0,3}(?:(?:no\b\.?|number|num\b|id\b|#)[ \t]{0,3}[:#]?|:)[ \t]{0,5})(\d{2,6}(?:[ -]\d{2,6}){1,5})(?![\d/]|[.,-]\d)/gi,
    mask: (m) => (m[2].replace(/\D/g, "").length >= 7 ? `${m[1]}[ID ••${last(m[2], 2)}]` : null),
  },
  {
    type: "account",
    re: /\b((?:account|acct|a\/c|member|policy|patient|customer|claim|subscriber|loan|reference|ref|invoice|case|consumer|folio|group|taxpayer|mrn|uhid|medical record|chart)\s{0,5}(?:no\.?|number|num|id|#)?\s{0,5}[:#.]?\s{0,5})([A-Z0-9][A-Z0-9-]{3,40}\d[A-Z0-9-]{0,40})\b(?![.,]\d)/gi,
    mask: (m) =>
      // "Invoice 2026-12-14" and "policy 2026-27" are dates, not numbers to hide.
      /^(?:(?:19|20)\d\d-\d{1,2}(?:-\d{1,2})?|\d{1,2}-\d{1,2}-(?:19|20)\d\d)$/.test(m[2]) ? null : `${m[1]}[ID ••${last(m[2], 2)}]`,
  },
  {
    type: "phone",
    re: /(?<![\d$₹€£.,])(?:\+\d{1,3}[\s.-]?)?(?:\(\d{3}\)\s?|\b\d{3}[\s.-])\d{3}[\s.-]\d{4}\b|(?<![\d$₹€£.,])(?:\+91[\s-]?)\b[6-9]\d{4}\s?\d{5}\b/g,
    mask: () => "[PHONE]",
  },
  {
    // Any number written with a country code, and UK style numbers that start with 0.
    type: "phone",
    re: /(?<![\w+])(?:\+\d{1,3}(?: ?\(0\))?(?:[ .-]?\(?\d{2,5}\)?){2,5}|\(?0\d{2,4}\)?(?:[ -]?\d{3,4}){2})(?![\d/]|[.,-]\d)/g,
    mask: (m) => {
      const n = m[0].replace(/\D/g, "").length;
      return n >= 10 && n <= 15 ? "[PHONE]" : null;
    },
  },
  {
    // Ten digits with no separators: an Indian mobile number, or any number the text says to call.
    type: "phone",
    re: /(?<![\w$₹€£.,/-])(?:[6-9]\d{4} ?\d{5}|(?<=\b(?:call|dial|phone|tel|telephone|mobile|mob|cell|text|sms|contact|whatsapp|helpline|department|us|at|on)\b(?: (?:no|number))?[.:]? {0,3})[2-9]\d{9})(?![\w/]|[.,-]\d)/gi,
    mask: () => "[PHONE]",
  },
  {
    type: "name",
    re: new RegExp(
      `(?<![\\p{L}\\d])((?:(?:Dear|DEAR|Hi|Hello)(?:[ \\t]{1,3}${TITLE})?|(?:${NAME_LABEL}):(?:[ \\t]{1,5}${TITLE})?(?:[ \\t]{0,5}Tenant)?|(?:Attn|Attention)(?:[ \\t]{1,3}${TITLE})?|${TITLE}(?:[ \\t]{0,3}(?:and|&)[ \\t]{0,3}${TITLE})?)[ \\t]{0,20}(?:\\n[ \\t]{0,5})?)(${NAME})`,
      "gu",
    ),
    mask: (m) => {
      if (!/[\s:.]$/.test(m[1])) return null;
      const name = trimName(m[2]);
      if (!name) return null;
      const rest = m[2].slice(name.length);
      const restOfLine = rest + m.input.slice(m.index + m[0].length, m.index + m[0].length + 60).split("\n")[0];
      // "To:", "Client:" and "Customer:" often name a company.
      if (/\b(?:llc|llp|ltd|limited|inc|plc|pvt|bank|department|dept|office|council|hospital|clinic|university|school|management|services|society)\b/i.test(restOfLine) && /^(?:to|bill to|client|customer|attn|attention|tenant|member|insured|taxpayer):/i.test(m[1])) return null;
      // "To: Payroll" or "Client: Tidewater" is as likely to be a team or a firm as a person.
      if (/^(?:to|bill to|client|customer|attn|attention):?\s*$/i.test(m[1]) && !/\s/.test(name)) return null;
      return `${m[1]}[NAME]${rest}`;
    },
  },
  {
    type: "address",
    re: new RegExp(
      `(?<![\\w$₹€£.,/-])(\\d{1,5}[A-Za-z]?(?:[/-]\\d{1,4}[A-Za-z]?)?),?[ \\t]{1,3}((?:[A-Z][A-Za-z'.]{0,24}[ \\t]{1,3}|\\d{1,3}(?:st|nd|rd|th)[ \\t]{1,3}){1,4})(${STREET})\\b\\.?(?:,?[ \\t]{0,3}(?:Apt|Apartment|Unit|Suite|Flat|#)\\.?[ \\t]{0,3}[\\w-]{1,8})?`,
      "g",
    ),
    mask: (m) => {
      // "2026 Ashgrove County Court" is a year and a court, not a house number.
      if (/^(?:19|20)\d\d$/.test(m[1]) && /^(?:Court|Ct|Way|Place|Main|Cross|Close)$/.test(m[3])) return null;
      if (/\b(?:County|District|Supreme|High|Claims|Magistrates?|Superior|Federal|Civil)\s+$/.test(m[2]) && /^(?:Court|Ct)$/.test(m[3])) return null;
      return "[ADDRESS]";
    },
  },
];

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Mask personal details. Running it again on its own output changes nothing:
 * the server masks text the browser has already masked, and the quotes in a
 * report point at character positions in the masked text.
 */
export function redact(input: string): RedactionResult {
  let text = input;
  const redactions: Redaction[] = [];
  const names = new Set<string>();
  for (const rule of RULES) {
    rule.re.lastIndex = 0;
    text = text.replace(rule.re, (...args) => {
      const groups = args.slice(0, -2).filter((a) => typeof a === "string" || a === undefined) as string[];
      const m = Object.assign([...groups], { index: args[args.length - 2] as number, input: text }) as unknown as RegExpExecArray;
      const replacement = rule.mask(m);
      if (replacement === null) return m[0];
      if (rule.type === "name") names.add(trimName(m[2]));
      redactions.push({ type: rule.type, original: m[0], replacement });
      return replacement;
    });
  }
  // A name found once (after "Dear", "Patient:" ...) is masked everywhere it appears.
  for (const name of names) {
    const parts = name.split(/\s+/).filter((p) => p.replace(/\./g, "").length > 1);
    if (parts.length < 2) continue;
    const variants = new Set([name, parts.join(" "), `${parts[0]} ${parts[parts.length - 1]}`]);
    for (const v of variants) {
      const re = new RegExp(`(?<![\\p{L}\\d])${escapeRe(v).replace(/\s+/g, "\\s{1,3}")}(?![\\p{L}\\d])`, "giu");
      text = text.replace(re, (hit) => {
        redactions.push({ type: "name", original: hit, replacement: "[NAME]" });
        return "[NAME]";
      });
    }
  }
  return { text, redactions };
}

export function summarizeRedactions(redactions: Redaction[]): { type: RedactionType; count: number }[] {
  const counts = new Map<RedactionType, number>();
  for (const r of redactions) counts.set(r.type, (counts.get(r.type) ?? 0) + 1);
  return [...counts.entries()].map(([type, count]) => ({ type, count }));
}
