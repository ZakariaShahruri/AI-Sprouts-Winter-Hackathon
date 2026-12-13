import { INTEREST_LENGTH_MAX, INTERESTS_MAX } from "@/lib/schemas";

export type AddInterestsResult = {
  interests: string[];
  /** True when at least one new entry was dropped for going over the limit. */
  overLimit: boolean;
};

function normalize(entry: string): string {
  return entry.trim().slice(0, INTEREST_LENGTH_MAX).trim();
}

/**
 * Adds entries to the list: trims them, drops blanks and case-insensitive
 * duplicates, and stops at the limit.
 */
export function addInterests(
  current: readonly string[],
  entries: readonly string[],
  max: number = INTERESTS_MAX,
): AddInterestsResult {
  const next = [...current];
  const seen = new Set(current.map((entry) => entry.toLowerCase()));
  let overLimit = false;
  for (const raw of entries) {
    const entry = normalize(raw);
    if (!entry || seen.has(entry.toLowerCase())) continue;
    if (next.length >= max) {
      overLimit = true;
      continue;
    }
    next.push(entry);
    seen.add(entry.toLowerCase());
  }
  return { interests: next, overLimit };
}

/** Splits typed text on commas: everything before the last comma is complete. */
export function splitOnCommas(text: string): {
  complete: string[];
  rest: string;
} {
  const parts = text.split(",");
  const rest = parts.pop() ?? "";
  return { complete: parts, rest };
}
