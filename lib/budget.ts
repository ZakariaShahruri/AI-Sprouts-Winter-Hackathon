import type { CheersTally, ElfId, Gift, TranscriptEntry } from "@/lib/schemas";

export function fitsBudget(gift: Gift, budget: number): boolean {
  return gift.estimatedPrice <= budget;
}

export function filterToBudget(gifts: readonly Gift[], budget: number): Gift[] {
  return gifts.filter((gift) => fitsBudget(gift, budget));
}

const wholeDollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const withCents = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** $40 for whole amounts, $12.50 otherwise. */
export function formatPrice(amount: number): string {
  return Number.isInteger(amount)
    ? wholeDollars.format(amount)
    : withCents.format(amount);
}

/** Each elf's most recent champion. Elves can switch sides in round 2. */
function latestChampions(
  transcript: readonly TranscriptEntry[],
): Map<ElfId, string> {
  const champions = new Map<ElfId, string>();
  for (const entry of transcript) {
    if (entry.kind === "elf") champions.set(entry.elf, entry.championGiftId);
  }
  return champions;
}

/** The cheers tally is a running count, so the last one wins. */
function latestTally(
  transcript: readonly TranscriptEntry[],
): CheersTally | undefined {
  let tally: CheersTally | undefined;
  for (const entry of transcript) {
    if (entry.kind === "cheers") tally = entry.tally;
  }
  return tally;
}

function supportByGift(
  transcript: readonly TranscriptEntry[],
): Map<string, number> {
  const tally = latestTally(transcript);
  const support = new Map<string, number>();
  for (const [elf, giftId] of latestChampions(transcript)) {
    const votes = 1 + (tally?.[elf] ?? 0);
    support.set(giftId, (support.get(giftId) ?? 0) + votes);
  }
  return support;
}

/**
 * Santa's fallback: the in-budget gift with the most support (one point for
 * each elf championing it, plus that elf's cheers). Ties go to the cheaper
 * gift, then to the earlier one in the list. Undefined if nothing fits.
 */
export function fallbackPick(
  gifts: readonly Gift[],
  transcript: readonly TranscriptEntry[],
  budget: number,
): Gift | undefined {
  const support = supportByGift(transcript);
  const score = (gift: Gift) => support.get(gift.id) ?? 0;

  let best: Gift | undefined;
  for (const gift of filterToBudget(gifts, budget)) {
    if (
      best === undefined ||
      score(gift) > score(best) ||
      (score(gift) === score(best) && gift.estimatedPrice < best.estimatedPrice)
    ) {
      best = gift;
    }
  }
  return best;
}
