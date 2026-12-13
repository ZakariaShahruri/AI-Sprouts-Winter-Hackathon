import { zodTextFormat } from "openai/helpers/zod";
import { describe, expect, it } from "vitest";

import {
  BUDGET_MAX,
  BUDGET_MIN,
  CROWD_NOTE_MAX,
  ELF_TEXT_MAX,
  ElfMetaSchema,
  ElfTurnRequestSchema,
  EXCLUDE_MAX,
  GIFT_DESCRIPTION_MAX,
  GIFT_NAME_MAX,
  GIFT_WHY_MAX,
  GIFTS_MAX,
  GIFTS_MIN,
  GiftListSchema,
  GiftSchema,
  HECKLE_MAX,
  IdeasRequestSchema,
  IdeasResponseSchema,
  INTEREST_LENGTH_MAX,
  INTERESTS_MAX,
  isMoodFor,
  META_DELIMITER,
  NAME_MAX,
  NOTES_MAX,
  RecipientSchema,
  RULING_MAX,
  SantaModelOutputSchema,
  SantaRequestSchema,
  SantaResponseSchema,
  SavedGiftSchema,
  TAG_LINE_MAX,
  TRANSCRIPT_MAX,
  TranscriptEntrySchema,
  TranscriptSchema,
  VERDICT_REASON_MAX,
  VerdictSchema,
  verdictFromModelOutput,
  VIBE_MAX,
  type Gift,
  type Recipient,
  type SantaModelOutput,
  type TranscriptEntry,
  type Verdict,
} from "@/lib/schemas";

const recipient: Recipient = {
  name: "Test Person",
  ageGroup: "adult",
  interests: ["kites"],
  budget: 50,
};

function gift(id: string, overrides: Partial<Gift> = {}): Gift {
  return {
    id,
    name: `Gift ${id}`,
    description: "A thing.",
    estimatedPrice: 10,
    category: "useful",
    whyItFits: "Because.",
    ...overrides,
  };
}

const gifts: Gift[] = ["a", "b", "c", "d"].map((id) => gift(id));

const elfEntry: TranscriptEntry = {
  kind: "elf",
  elf: "bolt",
  text: "Let's be sensible.",
  mood: "smug",
  championGiftId: "a",
  targets: "holly",
};

const verdict: Verdict = {
  pickGiftId: "a",
  reason: "It fits.",
  rulings: { bolt: "Good.", holly: "Lovely.", jinx: "Loud." },
  crowdNote: "The crowd liked it.",
  tagPoem: ["one", "two", "three", "four"],
  card: {
    priceRange: "$5 to $10",
    whereToFind: "Hobby shops",
    wrappingTip: "Use string.",
    pairsWellWith: "Cocoa",
  },
  santaMood: "delighted",
};

const over = (max: number) => "x".repeat(max + 1);
const exactly = (max: number) => "x".repeat(max);

describe("META_DELIMITER", () => {
  it("is the agreed marker", () => {
    expect(META_DELIMITER).toBe("<<<META>>>");
  });
});

describe("RecipientSchema", () => {
  it("accepts a valid recipient, with and without optional fields", () => {
    expect(RecipientSchema.safeParse(recipient).success).toBe(true);
    expect(
      RecipientSchema.safeParse({ ...recipient, vibe: "cozy", notes: "Hi" })
        .success,
    ).toBe(true);
  });

  it("trims the name and interests", () => {
    const parsed = RecipientSchema.parse({
      ...recipient,
      name: "  Ann  ",
      interests: [" kites "],
    });
    expect(parsed.name).toBe("Ann");
    expect(parsed.interests).toEqual(["kites"]);
  });

  it.each([
    ["name at the limit", { name: exactly(NAME_MAX) }, true],
    ["name one over", { name: over(NAME_MAX) }, false],
    ["empty name", { name: "   " }, false],
    ["no interests", { interests: [] }, false],
    [
      "interests at the limit",
      { interests: Array(INTERESTS_MAX).fill("x") },
      true,
    ],
    [
      "one interest too many",
      { interests: Array(INTERESTS_MAX + 1).fill("x") },
      false,
    ],
    ["interest one over", { interests: [over(INTEREST_LENGTH_MAX)] }, false],
    ["budget at the minimum", { budget: BUDGET_MIN }, true],
    ["budget below the minimum", { budget: BUDGET_MIN - 0.01 }, false],
    ["budget at the maximum", { budget: BUDGET_MAX }, true],
    ["budget one over", { budget: BUDGET_MAX + 1 }, false],
    ["vibe one over", { vibe: over(VIBE_MAX) }, false],
    ["notes one over", { notes: over(NOTES_MAX) }, false],
    ["unknown age group", { ageGroup: "toddler" }, false],
  ])("%s", (_label, patch, ok) => {
    expect(RecipientSchema.safeParse({ ...recipient, ...patch }).success).toBe(
      ok,
    );
  });
});

describe("GiftSchema", () => {
  it("accepts a valid gift", () => {
    expect(GiftSchema.safeParse(gift("a")).success).toBe(true);
  });

  it.each([
    ["name one over", { name: over(GIFT_NAME_MAX) }],
    ["description one over", { description: over(GIFT_DESCRIPTION_MAX) }],
    ["whyItFits one over", { whyItFits: over(GIFT_WHY_MAX) }],
    ["zero price", { estimatedPrice: 0 }],
    ["price over the max budget", { estimatedPrice: BUDGET_MAX + 1 }],
    ["unknown category", { category: "boring" }],
  ])("rejects %s", (_label, patch) => {
    expect(GiftSchema.safeParse({ ...gift("a"), ...patch }).success).toBe(
      false,
    );
  });
});

describe("GiftListSchema", () => {
  it("accepts between the min and max number of gifts", () => {
    expect(GiftListSchema.safeParse(gifts.slice(0, GIFTS_MIN)).success).toBe(
      true,
    );
    const six = Array.from({ length: GIFTS_MAX }, (_, i) => gift(`g${i}`));
    expect(GiftListSchema.safeParse(six).success).toBe(true);
  });

  it("rejects one under the min and one over the max", () => {
    expect(
      GiftListSchema.safeParse(gifts.slice(0, GIFTS_MIN - 1)).success,
    ).toBe(false);
    const seven = Array.from({ length: GIFTS_MAX + 1 }, (_, i) =>
      gift(`g${i}`),
    );
    expect(GiftListSchema.safeParse(seven).success).toBe(false);
  });

  it("rejects duplicate ids", () => {
    expect(
      GiftListSchema.safeParse([...gifts.slice(0, 3), gift("a")]).success,
    ).toBe(false);
  });
});

describe("TranscriptEntrySchema", () => {
  it("accepts each kind", () => {
    expect(TranscriptEntrySchema.safeParse(elfEntry).success).toBe(true);
    expect(
      TranscriptEntrySchema.safeParse({ kind: "heckle", text: "Boo!" }).success,
    ).toBe(true);
    expect(
      TranscriptEntrySchema.safeParse({
        kind: "cheers",
        tally: { bolt: 0, holly: 2, jinx: 5 },
      }).success,
    ).toBe(true);
  });

  it("rejects an unknown kind", () => {
    expect(
      TranscriptEntrySchema.safeParse({ kind: "applause", text: "Yay" })
        .success,
    ).toBe(false);
  });

  it("rejects a mood that belongs to a different elf", () => {
    expect(
      TranscriptEntrySchema.safeParse({ ...elfEntry, mood: "swooning" })
        .success,
    ).toBe(false);
  });

  it("enforces text limits", () => {
    expect(
      TranscriptEntrySchema.safeParse({ ...elfEntry, text: over(ELF_TEXT_MAX) })
        .success,
    ).toBe(false);
    expect(
      TranscriptEntrySchema.safeParse({
        kind: "heckle",
        text: exactly(HECKLE_MAX),
      }).success,
    ).toBe(true);
    expect(
      TranscriptEntrySchema.safeParse({
        kind: "heckle",
        text: over(HECKLE_MAX),
      }).success,
    ).toBe(false);
  });

  it("rejects negative or fractional cheers", () => {
    for (const bolt of [-1, 1.5]) {
      expect(
        TranscriptEntrySchema.safeParse({
          kind: "cheers",
          tally: { bolt, holly: 0, jinx: 0 },
        }).success,
      ).toBe(false);
    }
  });

  it("caps the transcript length", () => {
    const heckle = { kind: "heckle", text: "Hi" };
    expect(
      TranscriptSchema.safeParse(Array(TRANSCRIPT_MAX).fill(heckle)).success,
    ).toBe(true);
    expect(
      TranscriptSchema.safeParse(Array(TRANSCRIPT_MAX + 1).fill(heckle))
        .success,
    ).toBe(false);
  });
});

describe("isMoodFor", () => {
  it("checks a mood against one character's list", () => {
    expect(isMoodFor("bolt", "smug")).toBe(true);
    expect(isMoodFor("bolt", "gleeful")).toBe(false);
    expect(isMoodFor("santa", "stern")).toBe(true);
    expect(isMoodFor("santa", "neutral")).toBe(false);
  });
});

describe("ElfMetaSchema", () => {
  it("accepts a trailer with or without targets", () => {
    expect(
      ElfMetaSchema.safeParse({ mood: "gleeful", championGiftId: "a" }).success,
    ).toBe(true);
    expect(
      ElfMetaSchema.safeParse({
        mood: "teary",
        championGiftId: "a",
        targets: "bolt",
      }).success,
    ).toBe(true);
  });

  it("rejects an unknown mood or target", () => {
    expect(
      ElfMetaSchema.safeParse({ mood: "sleepy", championGiftId: "a" }).success,
    ).toBe(false);
    expect(
      ElfMetaSchema.safeParse({
        mood: "smug",
        championGiftId: "a",
        targets: "santa",
      }).success,
    ).toBe(false);
  });
});

describe("VerdictSchema", () => {
  it("accepts a valid verdict, with or without a crowd note", () => {
    expect(VerdictSchema.safeParse(verdict).success).toBe(true);
    const noCrowd = { ...verdict, crowdNote: undefined };
    expect(VerdictSchema.safeParse(noCrowd).success).toBe(true);
  });

  it.each([
    ["a three-line poem", { tagPoem: ["a", "b", "c"] }],
    ["a five-line poem", { tagPoem: ["a", "b", "c", "d", "e"] }],
    ["a poem line one over", { tagPoem: ["a", "b", "c", over(TAG_LINE_MAX)] }],
    ["reason one over", { reason: over(VERDICT_REASON_MAX) }],
    ["crowd note one over", { crowdNote: over(CROWD_NOTE_MAX) }],
    [
      "a ruling one over",
      { rulings: { ...verdict.rulings, jinx: over(RULING_MAX) } },
    ],
    ["a missing ruling", { rulings: { bolt: "a", holly: "b" } }],
    ["a stern verdict", { santaMood: "stern" }],
  ])("rejects %s", (_label, patch) => {
    expect(VerdictSchema.safeParse({ ...verdict, ...patch }).success).toBe(
      false,
    );
  });
});

describe("SantaModelOutputSchema", () => {
  const output: SantaModelOutput = { ...verdict, crowdNote: null };

  it("converts to a verdict, dropping a null crowd note", () => {
    const result = verdictFromModelOutput(output);
    expect(result).not.toHaveProperty("crowdNote");
    expect(VerdictSchema.parse(result)).toEqual(result);
  });

  it("keeps a crowd note when there is one", () => {
    const result = verdictFromModelOutput({ ...output, crowdNote: "Loud!" });
    expect(result.crowdNote).toBe("Loud!");
  });

  it("works with strict structured output", () => {
    expect(() => zodTextFormat(SantaModelOutputSchema, "santa")).not.toThrow();
    expect(() => zodTextFormat(IdeasResponseSchema, "ideas")).not.toThrow();
  });
});

describe("request and response schemas", () => {
  it("accepts an ideas request, with and without exclusions", () => {
    expect(IdeasRequestSchema.safeParse({ recipient }).success).toBe(true);
    expect(
      IdeasRequestSchema.safeParse({ recipient, exclude: ["Gift a"] }).success,
    ).toBe(true);
    expect(
      IdeasRequestSchema.safeParse({
        recipient,
        exclude: Array(EXCLUDE_MAX + 1).fill("x"),
      }).success,
    ).toBe(false);
  });

  it("accepts an ideas response", () => {
    expect(IdeasResponseSchema.safeParse({ gifts }).success).toBe(true);
  });

  it("accepts an elf turn request only for rounds 1 and 2", () => {
    const request = {
      elf: "jinx",
      round: 1,
      recipient,
      gifts,
      transcript: [elfEntry],
    };
    expect(ElfTurnRequestSchema.safeParse(request).success).toBe(true);
    expect(
      ElfTurnRequestSchema.safeParse({ ...request, round: 2 }).success,
    ).toBe(true);
    expect(
      ElfTurnRequestSchema.safeParse({ ...request, round: 3 }).success,
    ).toBe(false);
    expect(
      ElfTurnRequestSchema.safeParse({ ...request, elf: "santa" }).success,
    ).toBe(false);
  });

  it("accepts a santa request and response", () => {
    expect(
      SantaRequestSchema.safeParse({ recipient, gifts, transcript: [] })
        .success,
    ).toBe(true);
    expect(SantaResponseSchema.safeParse({ verdict }).success).toBe(true);
  });
});

describe("SavedGiftSchema", () => {
  it("accepts a saved gift and rejects a bad date", () => {
    const saved = {
      id: "s1",
      recipientName: "Ann",
      gift: gift("a"),
      savedAt: "2026-12-13T10:00:00Z",
    };
    expect(SavedGiftSchema.safeParse(saved).success).toBe(true);
    expect(
      SavedGiftSchema.safeParse({ ...saved, savedAt: "yesterday" }).success,
    ).toBe(false);
  });
});
