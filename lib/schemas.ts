import { z } from "zod";

/**
 * The data contract. Every shape the app passes around is defined here once,
 * and the TypeScript types are inferred from these schemas.
 */

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Separates an elf's streamed line from its JSON meta trailer. */
export const META_DELIMITER = "<<<META>>>";

export const NAME_MAX = 40;
export const INTERESTS_MIN = 1;
export const INTERESTS_MAX = 8;
export const INTEREST_LENGTH_MAX = 40;
export const BUDGET_MIN = 1;
export const BUDGET_MAX = 10000;
export const VIBE_MAX = 80;
export const NOTES_MAX = 200;

export const GIFT_ID_MAX = 40;
export const GIFT_NAME_MAX = 80;
export const GIFT_DESCRIPTION_MAX = 160;
export const GIFT_WHY_MAX = 140;
export const GIFTS_MIN = 4;
export const GIFTS_MAX = 6;
export const EXCLUDE_MAX = 24;

export const ELF_TEXT_MAX = 600;
export const HECKLE_MAX = 120;
export const CHEERS_MAX = 9999;
export const TRANSCRIPT_MAX = 40;
export const DEBATE_ROUNDS = [1, 2] as const;

export const VERDICT_REASON_MAX = 300;
export const RULING_MAX = 160;
export const CROWD_NOTE_MAX = 160;
export const TAG_LINE_MAX = 60;
export const TAG_POEM_LINES = 4;
export const CARD_FIELD_MAX = 120;

// ---------------------------------------------------------------------------
// Ids and enums
// ---------------------------------------------------------------------------

export const AGE_GROUPS = ["kid", "teen", "adult", "senior"] as const;
export const AgeGroupSchema = z.enum(AGE_GROUPS);
export type AgeGroup = z.infer<typeof AgeGroupSchema>;

export const GIFT_CATEGORIES = ["useful", "meaningful", "wild"] as const;
export const GiftCategorySchema = z.enum(GIFT_CATEGORIES);
export type GiftCategory = z.infer<typeof GiftCategorySchema>;

export const ELF_IDS = ["bolt", "holly", "jinx"] as const;
export const ElfIdSchema = z.enum(ELF_IDS);
export type ElfId = z.infer<typeof ElfIdSchema>;

export const CHARACTER_IDS = [...ELF_IDS, "santa"] as const;
export const CharacterIdSchema = z.enum(CHARACTER_IDS);
export type CharacterId = z.infer<typeof CharacterIdSchema>;

// ---------------------------------------------------------------------------
// Moods
// ---------------------------------------------------------------------------

export const BOLT_MOODS = [
  "neutral",
  "calculating",
  "smug",
  "unimpressed",
  "outraged",
  "defeated",
] as const;
export const HOLLY_MOODS = [
  "neutral",
  "swooning",
  "teary",
  "hurt",
  "inspired",
  "triumphant",
] as const;
export const JINX_MOODS = [
  "neutral",
  "gleeful",
  "scheming",
  "offended",
  "explosive",
  "sulking",
] as const;
export const SANTA_MOODS = [
  "pondering",
  "amused",
  "delighted",
  "stern",
] as const;

export const BoltMoodSchema = z.enum(BOLT_MOODS);
export const HollyMoodSchema = z.enum(HOLLY_MOODS);
export const JinxMoodSchema = z.enum(JINX_MOODS);
export const SantaMoodSchema = z.enum(SANTA_MOODS);
/** Any elf's mood. Use isMoodFor to check it belongs to a given elf. */
export const ElfMoodSchema = z.union([
  BoltMoodSchema,
  HollyMoodSchema,
  JinxMoodSchema,
]);

export type BoltMood = z.infer<typeof BoltMoodSchema>;
export type HollyMood = z.infer<typeof HollyMoodSchema>;
export type JinxMood = z.infer<typeof JinxMoodSchema>;
export type SantaMood = z.infer<typeof SantaMoodSchema>;
export type ElfMood = z.infer<typeof ElfMoodSchema>;

export type MoodFor<C extends CharacterId> = {
  bolt: BoltMood;
  holly: HollyMood;
  jinx: JinxMood;
  santa: SantaMood;
}[C];

export const MOOD_SCHEMAS = {
  bolt: BoltMoodSchema,
  holly: HollyMoodSchema,
  jinx: JinxMoodSchema,
  santa: SantaMoodSchema,
} as const;

/** The mood an elf falls back to when its meta trailer is missing. */
export const NEUTRAL_MOOD = "neutral" satisfies ElfMood;

export function isMoodFor(character: CharacterId, mood: string): boolean {
  return MOOD_SCHEMAS[character].safeParse(mood).success;
}

// ---------------------------------------------------------------------------
// Recipient and gifts
// ---------------------------------------------------------------------------

const InterestSchema = z.string().trim().min(1).max(INTEREST_LENGTH_MAX);

export const RecipientSchema = z.object({
  name: z.string().trim().min(1).max(NAME_MAX),
  ageGroup: AgeGroupSchema,
  interests: z.array(InterestSchema).min(INTERESTS_MIN).max(INTERESTS_MAX),
  budget: z.number().min(BUDGET_MIN).max(BUDGET_MAX),
  vibe: z.string().trim().max(VIBE_MAX).optional(),
  notes: z.string().trim().max(NOTES_MAX).optional(),
});
export type Recipient = z.infer<typeof RecipientSchema>;

export const GiftIdSchema = z.string().min(1).max(GIFT_ID_MAX);

export const GiftSchema = z.object({
  id: GiftIdSchema,
  name: z.string().min(1).max(GIFT_NAME_MAX),
  description: z.string().min(1).max(GIFT_DESCRIPTION_MAX),
  estimatedPrice: z.number().positive().max(BUDGET_MAX),
  category: GiftCategorySchema,
  whyItFits: z.string().min(1).max(GIFT_WHY_MAX),
});
export type Gift = z.infer<typeof GiftSchema>;

function hasUniqueIds(gifts: readonly Gift[]): boolean {
  return new Set(gifts.map((gift) => gift.id)).size === gifts.length;
}

/** A list of gift ideas, as shown on screen and sent back to the elves. */
export const GiftListSchema = z
  .array(GiftSchema)
  .min(GIFTS_MIN)
  .max(GIFTS_MAX)
  .refine(hasUniqueIds, { message: "Gift ids must be unique" });

// ---------------------------------------------------------------------------
// Transcript
// ---------------------------------------------------------------------------

export const CheersTallySchema = z.object({
  bolt: z.number().int().min(0).max(CHEERS_MAX),
  holly: z.number().int().min(0).max(CHEERS_MAX),
  jinx: z.number().int().min(0).max(CHEERS_MAX),
});
export type CheersTally = z.infer<typeof CheersTallySchema>;

export const ElfEntrySchema = z
  .object({
    kind: z.literal("elf"),
    elf: ElfIdSchema,
    text: z.string().min(1).max(ELF_TEXT_MAX),
    mood: ElfMoodSchema,
    championGiftId: GiftIdSchema,
    targets: ElfIdSchema.optional(),
  })
  .refine((entry) => isMoodFor(entry.elf, entry.mood), {
    message: "Mood does not belong to this elf",
    path: ["mood"],
  });
export type ElfEntry = z.infer<typeof ElfEntrySchema>;

export const HeckleEntrySchema = z.object({
  kind: z.literal("heckle"),
  text: z.string().trim().min(1).max(HECKLE_MAX),
});
export type HeckleEntry = z.infer<typeof HeckleEntrySchema>;

export const CheersEntrySchema = z.object({
  kind: z.literal("cheers"),
  tally: CheersTallySchema,
});
export type CheersEntry = z.infer<typeof CheersEntrySchema>;

/** Santa interrupting the debate from the bench (budget audit). */
export const SantaEntrySchema = z.object({
  kind: z.literal("santa"),
  text: z.string().trim().min(1).max(200),
});
export type SantaEntry = z.infer<typeof SantaEntrySchema>;

export const TranscriptEntrySchema = z.discriminatedUnion("kind", [
  ElfEntrySchema,
  HeckleEntrySchema,
  CheersEntrySchema,
  SantaEntrySchema,
]);
export type TranscriptEntry = z.infer<typeof TranscriptEntrySchema>;

export const TranscriptSchema = z
  .array(TranscriptEntrySchema)
  .max(TRANSCRIPT_MAX);

/** The JSON trailer after META_DELIMITER at the end of an elf's stream. */
export const ElfMetaSchema = z.object({
  mood: ElfMoodSchema,
  championGiftId: GiftIdSchema,
  targets: ElfIdSchema.optional(),
});
export type ElfMeta = z.infer<typeof ElfMetaSchema>;

// ---------------------------------------------------------------------------
// Verdict
// ---------------------------------------------------------------------------

const RulingSchema = z.string().min(1).max(RULING_MAX);
const TagLineSchema = z.string().min(1).max(TAG_LINE_MAX);
const CardFieldSchema = z.string().min(1).max(CARD_FIELD_MAX);
const CrowdNoteSchema = z.string().min(1).max(CROWD_NOTE_MAX);

export const RulingsSchema = z.object({
  bolt: RulingSchema,
  holly: RulingSchema,
  jinx: RulingSchema,
});
export type Rulings = z.infer<typeof RulingsSchema>;

export const GiftCardInfoSchema = z.object({
  priceRange: CardFieldSchema,
  whereToFind: CardFieldSchema,
  wrappingTip: CardFieldSchema,
  pairsWellWith: CardFieldSchema,
});
export type GiftCardInfo = z.infer<typeof GiftCardInfoSchema>;

/** Santa's moods on the verdict. "stern" is kept for mid-debate interruptions. */
export const VerdictSantaMoodSchema = SantaMoodSchema.exclude(["stern"]);
export type VerdictSantaMood = z.infer<typeof VerdictSantaMoodSchema>;

export const TagPoemSchema = z.tuple([
  TagLineSchema,
  TagLineSchema,
  TagLineSchema,
  TagLineSchema,
]);
export type TagPoem = z.infer<typeof TagPoemSchema>;

export const VerdictSchema = z.object({
  pickGiftId: GiftIdSchema,
  reason: z.string().min(1).max(VERDICT_REASON_MAX),
  rulings: RulingsSchema,
  crowdNote: CrowdNoteSchema.optional(),
  tagPoem: TagPoemSchema,
  card: GiftCardInfoSchema,
  santaMood: VerdictSantaMoodSchema,
});
export type Verdict = z.infer<typeof VerdictSchema>;

/**
 * The verdict as the model returns it. Strict structured output can't express
 * tuples or optional fields, so the poem is a fixed-length array and the crowd
 * note is nullable. Convert with verdictFromModelOutput.
 */
export const SantaModelOutputSchema = VerdictSchema.extend({
  crowdNote: CrowdNoteSchema.nullable(),
  tagPoem: z.array(TagLineSchema).length(TAG_POEM_LINES),
});
export type SantaModelOutput = z.infer<typeof SantaModelOutputSchema>;

export function verdictFromModelOutput(output: SantaModelOutput): Verdict {
  const { crowdNote, tagPoem, ...rest } = output;
  return {
    ...rest,
    ...(crowdNote === null ? {} : { crowdNote }),
    tagPoem: TagPoemSchema.parse(tagPoem),
  };
}

// ---------------------------------------------------------------------------
// Saved list
// ---------------------------------------------------------------------------

export const SavedGiftSchema = z.object({
  id: z.string().min(1),
  recipientName: RecipientSchema.shape.name,
  gift: GiftSchema,
  savedAt: z.iso.datetime(),
});
export type SavedGift = z.infer<typeof SavedGiftSchema>;

// ---------------------------------------------------------------------------
// API requests and responses
// ---------------------------------------------------------------------------

export const IdeasRequestSchema = z.object({
  recipient: RecipientSchema,
  exclude: z
    .array(z.string().min(1).max(GIFT_NAME_MAX))
    .max(EXCLUDE_MAX)
    .optional(),
});
export type IdeasRequest = z.infer<typeof IdeasRequestSchema>;

export const IdeasResponseSchema = z.object({ gifts: GiftListSchema });
export type IdeasResponse = z.infer<typeof IdeasResponseSchema>;

export const DebateRoundSchema = z.union([
  z.literal(DEBATE_ROUNDS[0]),
  z.literal(DEBATE_ROUNDS[1]),
]);
export type DebateRound = z.infer<typeof DebateRoundSchema>;

/** Season win counts per elf, passed to elf prompts as optional context. */
export const RivalryCountsSchema = z.object({
  bolt: z.number().int().min(0).max(9999),
  holly: z.number().int().min(0).max(9999),
  jinx: z.number().int().min(0).max(9999),
});
export type RivalryCounts = z.infer<typeof RivalryCountsSchema>;

export const ElfTurnRequestSchema = z.object({
  elf: ElfIdSchema,
  round: DebateRoundSchema,
  recipient: RecipientSchema,
  gifts: GiftListSchema,
  transcript: TranscriptSchema,
  rivalry: RivalryCountsSchema.optional(),
});
export type ElfTurnRequest = z.infer<typeof ElfTurnRequestSchema>;

export const SantaRequestSchema = z.object({
  recipient: RecipientSchema,
  gifts: GiftListSchema,
  transcript: TranscriptSchema,
});
export type SantaRequest = z.infer<typeof SantaRequestSchema>;

export const SantaResponseSchema = z.object({ verdict: VerdictSchema });
export type SantaResponse = z.infer<typeof SantaResponseSchema>;
