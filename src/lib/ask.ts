import { segments } from "@/lib/analysis/extract";

const STOP = new Set(
  "a an the is are was were be to of and or in on at for by with what when how why who which do does did i me my we our you your it this that there can will would should could if about from as much many any".split(" "),
);

/** Offline answer: the sentences that best match the question's words. */
export function retrieve(text: string, question: string, k = 3): string[] {
  const terms = question
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
  if (!terms.length) return [];
  const scored = segments(text)
    .map((s) => {
      const t = s.text.toLowerCase();
      let score = 0;
      for (const w of terms) if (t.includes(w.replace(/s$/, ""))) score += 1;
      return { s: s.text, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, k).map((x) => x.s);
}
