/** How much of a text the built-in rules can be trusted to have understood. */
export type Readable = "clear" | "other_language" | "unclear";

const ENGLISH = new Set("the and to of is your you for on in a by we this be or will not with are from at our if it have as that please".split(" "));
// Common words of the other Latin-script languages Plainly explains in. Words shared with English are left out.
const OTHER = new Set("el la los las de que su por para con una del se al le les des vous votre pour est dans et um uma não os seu sua em ang ng sa mga ay của và là không der die und das ist nicht".split(" "));

/**
 * The rules read English, and some Hindi. Saying "nothing alarming" about a Spanish
 * cut-off notice or a blurred photo would be false comfort, so this tells them apart.
 */
export function readability(text: string): Readable {
  const letters = text.match(/\p{L}/gu) ?? [];
  const latin = letters.filter((c) => /\p{Script=Latin}/u.test(c)).length;
  if (letters.length >= 12 && latin < letters.length * 0.5) return "other_language";
  const words = text.toLowerCase().match(/\p{L}+/gu) ?? [];
  if (words.length < 4) return "unclear";
  const english = words.filter((w) => ENGLISH.has(w)).length;
  const other = words.filter((w) => OTHER.has(w)).length;
  if (other >= 3 && other > english) return "other_language";
  return english || words.length < 12 ? "clear" : "unclear";
}
