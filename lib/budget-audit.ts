import { copy } from "@/lib/copy";
import type { Gift, TranscriptEntry } from "@/lib/schemas";

/** An elf backing a gift at this share of the budget or more gets audited. */
export const AUDIT_THRESHOLD = 0.9;

export function isExtravagant(gift: Gift | undefined, budget: number): boolean {
  return (
    !!gift && budget > 0 && gift.estimatedPrice >= budget * AUDIT_THRESHOLD
  );
}

/** Santa has already spoken up in this debate. */
export function alreadyAudited(
  transcript: readonly TranscriptEntry[],
): boolean {
  return transcript.some((entry) => entry.kind === "santa");
}

/** A stern line from the fallback list, chosen by turn so replays repeat. */
export function auditLine(seed: number): string {
  const lines = copy.court.auditLines;
  return lines[Math.abs(seed) % lines.length] ?? lines[0]!;
}
