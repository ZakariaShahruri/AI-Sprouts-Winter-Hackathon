/**
 * A last line of defence for family-friendly text. The prompts already ask
 * for clean content; this catches words with a double meaning (some of them
 * real bird names) and adult themes before anything reaches the screen.
 */

const BLOCKED_WORDS = [
  "tit",
  "tits",
  "titmouse",
  "booby",
  "boobies",
  "boob",
  "boobs",
  "cock",
  "cocks",
  "woodcock",
  "shag",
  "hooters",
  "dick",
  "ass",
  "arse",
  "sexy",
  "sex",
  "nude",
  "naked",
  "beer",
  "wine",
  "booze",
  "alcohol",
  "cocktail",
  "vodka",
  "whiskey",
  "whisky",
  "gun",
  "guns",
  "rifle",
  "knife",
  "knives",
  "cigar",
  "cigars",
  "vape",
] as const;

const BLOCKED = new RegExp(`\\b(?:${BLOCKED_WORDS.join("|")})\\b`, "i");

/** True when the text contains none of the blocked words. */
export function isFamilyFriendly(text: string): boolean {
  return !BLOCKED.test(text.replace(/[’']/g, "'"));
}

/** True when every piece of text passes. */
export function allFamilyFriendly(texts: readonly string[]): boolean {
  return texts.every(isFamilyFriendly);
}
