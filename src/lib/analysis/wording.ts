import type { Segment } from "./extract";
import { BIAS, WEIGHTS } from "./wording-weights";

/**
 * A safety net for scams that use none of the phrases in scam.ts. Each word and
 * pair of words has a fixed weight, learned from the example texts in eval/ by
 * eval/train-wording.mjs. Nothing is learned or sent anywhere at run time, and
 * the same text always gets the same score.
 */

/** Set where the training texts, each scored by weights that had not seen it, gave about 1% cautions on genuine ones. */
const THRESHOLD = 1;
/** With no money, secret or link in it, a message has nothing to steal. */
const AT_STAKE =
  /[$£€₹]|\b(?:money|pay(?:s|ing|ment)?|cash|che(?:que|ck)s?|bank|account|cards?|pin|codes?|passwords?|numbers?|fees?|deposit|transfer|buy|cost|funds?|savings|profits?|invest\w{0,5}|crypto|bitcoin|dollars|pounds|euros|rupees|https?|www)\b|\w\.[a-z]{2,24}\//i;
/** Long texts are contracts and letters, which these weights know little about. */
const MAX_CHARS = 3000;

/** Words and pairs in a text, with amounts, numbers and links each reduced to one word. */
export function wordingTokens(text: string): Set<string> {
  const words =
    text
      .slice(0, MAX_CHARS)
      .toLowerCase()
      .replace(/’/g, "'")
      .replace(/(?:https?:\/\/|www\.)\S{1,500}|\b[\w-]{1,63}(?:\.[\w-]{1,63}){1,5}\/\S{0,500}/g, " link ")
      .replace(/(?:[$£€₹]|\brs\.?)\s?\d[\d,.]*/g, " money ")
      .replace(/\d[\d,.]*/g, " num ")
      .match(/[a-z']+/g) ?? [];
  return new Set([...words, ...words.slice(1).map((w, i) => `${words[i]} ${w}`)]);
}

export const mentionsStake = (text: string) => AT_STAKE.test(text.slice(0, MAX_CHARS));

const weigh = (tokens: Set<string>) => [...tokens].flatMap((t) => (Object.hasOwn(WEIGHTS, t) ? [WEIGHTS[t]] : []));

/** The line that weighs most when the whole text reads like a scam, otherwise nothing. */
export function readsLikeScam(text: string, segs: Segment[]): Segment | undefined {
  if (!mentionsStake(text)) return undefined;
  const known = weigh(wordingTokens(text));
  const score = BIAS + known.reduce((a, w) => a + w, 0) / Math.sqrt(known.length || 1);
  if (score <= THRESHOLD) return undefined;
  const total = (seg: Segment) => weigh(wordingTokens(seg.text)).reduce((a, w) => a + w, 0);
  return segs.slice(0, 40).reduce((best, seg) => (total(seg) > total(best) ? seg : best));
}
