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

const NAME_WORD = "[A-Z][a-z]+(?:[-'][A-Z][a-z]+)?";
const NAME = `${NAME_WORD}(?:[ \\t]+[A-Z]\\.(?=[ \\t]))?(?:[ \\t]+${NAME_WORD}){0,2}`;

const RULES: Rule[] = [
  {
    type: "email",
    re: /\b[A-Za-z0-9._%+-]+@([A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g,
    mask: (m) => `[email]@${m[1]}`,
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
    re: /\b(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}\b/g,
    mask: () => "[SSN]",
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
    type: "account",
    re: /\b((?:account|acct|a\/c|member|policy|patient|customer|claim|subscriber|loan|reference|ref|invoice|case|consumer|folio|group|taxpayer)\s*(?:no\.?|number|num|id|#)?\s*[:#.]?\s*)([A-Z0-9][A-Z0-9-]{4,}\d[A-Z0-9-]*)\b/gi,
    mask: (m) => `${m[1]}[ID ••${last(m[2], 2)}]`,
  },
  {
    type: "phone",
    re: /(?<![\d$₹€£.,])(?:\+\d{1,3}[\s.-]?)?(?:\(\d{3}\)\s?|\b\d{3}[\s.-])\d{3}[\s.-]\d{4}\b|(?<![\d$₹€£.,])(?:\+91[\s-]?)\b[6-9]\d{4}\s?\d{5}\b/g,
    mask: () => "[PHONE]",
  },
  {
    type: "name",
    re: new RegExp(
      `\\b((?:Dear|Hi|Hello|Attn:?|Attention:?|Patient(?: name)?:|(?:Consumer|Customer|Account holder|Applicant|Insured) name:|Name:|Tenants?:?|Borrower:|Insured:|Guarantor:|Employee:|Member:|Taxpayer:|Mr\\.?|Mrs\\.?|Ms\\.?|Dr\\.?)\\s+)(${NAME})`,
      "g",
    ),
    mask: (m) => {
      const generic = /^(Customer|Sir|Madam|Valued|Member|User|Client|Patient|Tenant|Team|Account)\b/;
      return generic.test(m[2]) ? null : `${m[1]}[NAME]`;
    },
  },
  {
    type: "address",
    re: /\b\d{1,5}\s+(?:[A-Z][a-z]+\s){1,3}(?:Street|St|Avenue|Ave|Road|Rd|Lane|Ln|Drive|Dr|Boulevard|Blvd|Court|Ct|Way|Place|Pl|Terrace|Circle|Cir)\b\.?(?:,?\s*(?:Apt|Unit|Suite|#)\s*[\w-]+)?/g,
    mask: () => "[ADDRESS]",
  },
];

export function redact(input: string): RedactionResult {
  let text = input;
  const redactions: Redaction[] = [];
  for (const rule of RULES) {
    rule.re.lastIndex = 0;
    text = text.replace(rule.re, (...args) => {
      const groups = args.slice(0, -2).filter((a) => typeof a === "string" || a === undefined) as string[];
      const m = Object.assign([...groups], { index: 0, input: text }) as unknown as RegExpExecArray;
      const replacement = rule.mask(m);
      if (replacement === null) return m[0];
      redactions.push({ type: rule.type, original: m[0], replacement });
      return replacement;
    });
  }
  // A name found once (after "Dear", "Patient:" ...) is masked everywhere it appears.
  for (const r of redactions.filter((x) => x.type === "name")) {
    const name = r.original.replace(/^\S+(?:\s+name:)?\s+/i, "").trim();
    if (name.split(/\s+/).length < 2) continue;
    const parts = name.split(/\s+/);
    const variants = [name, parts[0] + " " + parts[parts.length - 1]];
    for (const v of variants) {
      const re = new RegExp(`\\b${v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "g");
      text = text.replace(re, () => {
        redactions.push({ type: "name", original: v, replacement: "[NAME]" });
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
