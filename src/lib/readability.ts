/**
 * Flesch-Kincaid grade level: roughly the US school grade needed to read a
 * text comfortably. Only meaningful for English; returns null otherwise.
 */

export interface Readability {
  grade: number;
  words: number;
  sentences: number;
  /** Share of sentences longer than 25 words. */
  longSentences: number;
}

function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const trimmed = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  const groups = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups?.length ?? 1);
}

export function readability(text: string): Readability | null {
  const clean = text.replace(/\[[A-Z ]+[^\]]*\]/g, "name");
  const latin = (clean.match(/[A-Za-z]/g) ?? []).length;
  const letters = (clean.match(/\p{L}/gu) ?? []).length;
  if (letters < 40 || latin / letters < 0.8) return null;
  const sentences = clean
    .split(/(?<=[.!?])\s+|\n{2,}|\n(?=[A-Z0-9])/)
    .map((s) => s.trim())
    // Headings and labels ("RENT.", "Amount due:") are not prose; they would make any text look easy.
    .filter((s) => (s.match(/[A-Za-z][A-Za-z'-]*/g) ?? []).length >= 4);
  const words = sentences.join(" ").match(/[A-Za-z][A-Za-z'-]*/g) ?? [];
  if (!sentences.length || words.length < 10) return null;
  const syl = words.reduce((n, w) => n + syllables(w), 0);
  const grade = 0.39 * (words.length / sentences.length) + 11.8 * (syl / words.length) - 15.59;
  const long = sentences.filter((s) => (s.match(/[A-Za-z][A-Za-z'-]*/g) ?? []).length > 25).length;
  return {
    grade: Math.max(1, Math.min(20, Math.round(grade * 10) / 10)),
    words: words.length,
    sentences: sentences.length,
    longSentences: Math.round((long / sentences.length) * 100),
  };
}

export function gradeLabel(grade: number, lang: "en" | "hi" = "en"): string {
  const en = grade <= 6 ? "easy" : grade <= 9 ? "plain" : grade <= 12 ? "high-school level" : grade <= 16 ? "college level" : "expert level";
  const hi = grade <= 6 ? "आसान" : grade <= 9 ? "सामान्य" : grade <= 12 ? "हाई-स्कूल स्तर" : grade <= 16 ? "कॉलेज स्तर" : "विशेषज्ञ स्तर";
  return lang === "hi" ? hi : en;
}
