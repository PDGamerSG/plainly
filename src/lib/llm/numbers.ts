/**
 * Number guard for AI-written text. A model may only mention numbers that
 * appear in the document or in the rules engine's findings; anything else
 * (a wrong year, a made-up amount) means the sentence cannot be trusted.
 */

const INDIC_DIGITS = /[०-९০-৯௦-௯౦-౯೦-೯൦-൯૦-૯੦-੯୦-୯]/g;
const DIGIT_BASES = [0x0966, 0x09e6, 0x0be6, 0x0c66, 0x0ce6, 0x0d66, 0x0ae6, 0x0a66, 0x0b66];

/** Map Devanagari, Bengali, Tamil, Telugu, Kannada, Malayalam, Gujarati, Gurmukhi and Odia digits to 0-9. */
export function asciiDigits(s: string): string {
  return s.replace(INDIC_DIGITS, (ch) => {
    const code = ch.charCodeAt(0);
    const base = DIGIT_BASES.find((b) => code >= b && code <= b + 9)!;
    return String(code - base);
  });
}

/** Numbers in a string, normalised: "3,768.00" -> "3768", "2.50" -> "2.5", "02" -> "2". */
export function numbersIn(s: string): string[] {
  return (asciiDigits(s).match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => {
    const v = Number(n.replace(/,/g, ""));
    return Number.isFinite(v) ? String(v) : n;
  });
}

/** Every number the model is allowed to use. */
export function allowedNumbers(sources: string[]): Set<string> {
  const set = new Set<string>();
  for (const s of sources) for (const n of numbersIn(s)) set.add(n);
  return set;
}

/** Numbers in `text` that are not in `allowed`. Empty when the text is safe. */
export function unsupportedNumbers(text: string, allowed: Set<string>): string[] {
  return numbersIn(text).filter((n) => !allowed.has(n));
}
