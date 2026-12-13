import { allFamilyFriendly } from "@/lib/content-guard";
import {
  fallbackPick,
  filterToBudget,
  fitsBudget,
  formatPrice,
} from "@/lib/budget";
import { CHARACTERS } from "@/lib/characters";
import {
  CARD_FIELD_MAX,
  CROWD_NOTE_MAX,
  ELF_IDS,
  RULING_MAX,
  TAG_LINE_MAX,
  VERDICT_REASON_MAX,
  VerdictSchema,
  type CheersTally,
  type ElfId,
  type Gift,
  type GiftCategory,
  type Rulings,
  type SantaRequest,
  type TranscriptEntry,
  type Verdict,
} from "@/lib/schemas";

/**
 * Makes sure Santa always delivers a usable verdict: the pick must be on the
 * list and in budget. A bad pick is re-asked once with the reason, and if that
 * fails too we build a safe verdict from a template.
 */

export type VerdictCheck = { ok: true } | { ok: false; reason: string };

export function checkVerdict(
  verdict: Verdict,
  request: SantaRequest,
): VerdictCheck {
  const { gifts, recipient } = request;
  const gift = gifts.find((candidate) => candidate.id === verdict.pickGiftId);
  if (!gift) {
    const ids = gifts.map((candidate) => `"${candidate.id}"`).join(", ");
    return {
      ok: false,
      reason: `pickGiftId "${verdict.pickGiftId}" is not on the list. Use one of: ${ids}.`,
    };
  }
  if (!fitsBudget(gift, recipient.budget)) {
    return {
      ok: false,
      reason: `${gift.name} costs about ${formatPrice(gift.estimatedPrice)}, over the ${formatPrice(recipient.budget)} budget. Pick a gift that fits.`,
    };
  }
  const texts = [
    verdict.reason,
    verdict.crowdNote ?? "",
    ...Object.values(verdict.rulings),
    ...verdict.tagPoem,
    ...Object.values(verdict.card),
  ];
  if (!allFamilyFriendly(texts)) {
    return {
      ok: false,
      reason:
        "Some words had a double meaning or an adult theme. Keep every word family-friendly.",
    };
  }
  if (!VerdictSchema.safeParse(verdict).success) {
    return { ok: false, reason: "Some fields were missing or too long." };
  }
  return { ok: true };
}

/** True when at least one gift on the list fits the budget. */
export function hasAffordableGift(request: SantaRequest): boolean {
  return filterToBudget(request.gifts, request.recipient.budget).length > 0;
}

// ---------------------------------------------------------------------------
// Fallback verdict
// ---------------------------------------------------------------------------

function clamp(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

function latestChampion(
  transcript: readonly TranscriptEntry[],
  elf: ElfId,
): string | undefined {
  let champion: string | undefined;
  for (const entry of transcript) {
    if (entry.kind === "elf" && entry.elf === elf) {
      champion = entry.championGiftId;
    }
  }
  return champion;
}

const RULING_OPENERS: { readonly [E in ElfId]: string } = {
  bolt: "Bolt, sensible as a snow shovel.",
  holly: "Holly, you've warmed this old heart.",
  jinx: "Jinx, you made the whole workshop gasp.",
};

function rulingFor(elf: ElfId, request: SantaRequest, pick: Gift): string {
  const opener = RULING_OPENERS[elf];
  const championId = latestChampion(request.transcript, elf);
  const champion = request.gifts.find((gift) => gift.id === championId);
  if (!champion) return opener;
  const ending =
    champion.id === pick.id
      ? `You backed the ${champion.name}, and so do I.`
      : `The ${champion.name} was a fine argument.`;
  return clamp(`${opener} ${ending}`, RULING_MAX);
}

function fallbackRulings(request: SantaRequest, pick: Gift): Rulings {
  const entries = ELF_IDS.map((elf) => [elf, rulingFor(elf, request, pick)]);
  return Object.fromEntries(entries) as Rulings;
}

function loudestElf(request: SantaRequest): ElfId | undefined {
  let tally: CheersTally | undefined;
  for (const entry of request.transcript) {
    if (entry.kind === "cheers") tally = entry.tally;
  }
  if (!tally) return undefined;
  const top = Math.max(...ELF_IDS.map((elf) => tally[elf]));
  if (top === 0) return undefined;
  return ELF_IDS.find((elf) => tally[elf] === top);
}

function fallbackCrowdNote(request: SantaRequest): string | undefined {
  const loudest = loudestElf(request);
  const heckled = request.transcript.some((entry) => entry.kind === "heckle");
  if (loudest) {
    const tail = heckled ? ", and I heard every heckle too." : ".";
    return clamp(
      `The gallery cheered loudest for ${CHARACTERS[loudest].name}${tail}`,
      CROWD_NOTE_MAX,
    );
  }
  if (heckled) return "I heard the gallery loud and clear, heckles and all.";
  return undefined;
}

const WHERE_TO_FIND: { readonly [C in GiftCategory]: string } = {
  useful: "Hardware, home goods or hobby shops",
  meaningful: "Craft fairs, bookshops or a local maker",
  wild: "Toy, gadget or novelty shops",
};

function priceRange(gift: Gift, budget: number): string {
  const low = Math.max(1, Math.floor((gift.estimatedPrice * 0.8) / 5) * 5);
  const high = Math.min(budget, Math.ceil((gift.estimatedPrice * 1.1) / 5) * 5);
  if (high <= low) return `Around ${formatPrice(gift.estimatedPrice)}`;
  return `${formatPrice(low)} to ${formatPrice(high)}`;
}

function fallbackTagPoem(name: string): Verdict["tagPoem"] {
  return [
    clamp(`For ${name}, with love and cheer,`, TAG_LINE_MAX),
    "The gift my elves fought for this year.",
    "Unwrap it slowly, take a peek,",
    "The workshop argued for a week!",
  ];
}

function buildVerdict(request: SantaRequest, pick: Gift): Verdict {
  const { recipient } = request;
  const crowdNote = fallbackCrowdNote(request);
  return {
    pickGiftId: pick.id,
    reason: clamp(
      `Ho ho ho! After hearing all three of my elves, I choose the ${pick.name} for ${recipient.name}. ${pick.whyItFits}`,
      VERDICT_REASON_MAX,
    ),
    rulings: fallbackRulings(request, pick),
    ...(crowdNote ? { crowdNote } : {}),
    tagPoem: fallbackTagPoem(recipient.name),
    card: {
      priceRange: priceRange(pick, recipient.budget),
      whereToFind: WHERE_TO_FIND[pick.category],
      wrappingTip: clamp(
        "Wrap it in red paper with a gold ribbon and tuck in a sprig of pine.",
        CARD_FIELD_MAX,
      ),
      pairsWellWith: "A handwritten card from you",
    },
    santaMood: "pondering",
  };
}

/**
 * The safe verdict: the in-budget gift with the most support, with neutral,
 * in-character text. Undefined only if no gift fits the budget.
 */
export function fallbackVerdict(request: SantaRequest): Verdict | undefined {
  const pick = fallbackPick(
    request.gifts,
    request.transcript,
    request.recipient.budget,
  );
  return pick ? buildVerdict(request, pick) : undefined;
}

// ---------------------------------------------------------------------------
// The guard
// ---------------------------------------------------------------------------

/** Asks Santa for a verdict. retryReason is set on the second attempt. */
export type AskSanta = (retryReason?: string) => Promise<Verdict>;

/** Errors worth one more try, such as output that broke the schema. */
export type IsRetryable = (error: unknown) => boolean;

export type GuardOutcome = {
  verdict: Verdict;
  source: "model" | "retry" | "fallback";
};

const FORMAT_RETRY_REASON =
  "It did not match the required format. Keep every field within its limit.";

/**
 * Asks Santa, re-asks once if the pick is invalid (or the output was
 * retryable), then falls back. Never throws once a gift fits the budget.
 */
export async function guardVerdict(
  request: SantaRequest,
  ask: AskSanta,
  isRetryable: IsRetryable,
): Promise<GuardOutcome> {
  let retryReason: string | undefined;

  for (const attempt of [0, 1] as const) {
    if (attempt === 1 && retryReason === undefined) break;
    try {
      const verdict = await ask(retryReason);
      const check = checkVerdict(verdict, request);
      if (check.ok) {
        return { verdict, source: attempt === 0 ? "model" : "retry" };
      }
      retryReason = check.reason;
    } catch (error) {
      retryReason = isRetryable(error) ? FORMAT_RETRY_REASON : undefined;
    }
  }

  const verdict = fallbackVerdict(request);
  if (!verdict) throw new Error("No gift fits the budget");
  return { verdict, source: "fallback" };
}
