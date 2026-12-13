import { describe, expect, it } from "vitest";

import { fitsBudget } from "@/lib/budget";
import { CHARACTERS } from "@/lib/characters";
import { elfTurns, toElfStream } from "@/lib/fixtures/fixture";
import { FIXTURE_IDS, FIXTURES } from "@/lib/fixtures/registry";
import { getPreset, PRESET_IDS } from "@/lib/presets";
import {
  ElfMetaSchema,
  GIFT_CATEGORIES,
  GiftListSchema,
  META_DELIMITER,
  RecipientSchema,
  TranscriptSchema,
  VerdictSchema,
  type ElfEntry,
  type ElfId,
} from "@/lib/schemas";

const EMOJI = /\p{Extended_Pictographic}/u;
const NICKNAMES: Record<ElfId, string[]> = {
  bolt: ["Bolt", "Captain Clipboard"],
  holly: ["Holly"],
  jinx: ["Jinx"],
};

function allStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(allStrings);
  if (value && typeof value === "object") {
    return Object.values(value).flatMap(allStrings);
  }
  return [];
}

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

describe.each(FIXTURE_IDS)("%s fixture", (id) => {
  const fixture = FIXTURES[id];
  const turns = elfTurns(fixture.transcript);
  const giftName = (giftId: string) =>
    fixture.ideas.find((gift) => gift.id === giftId)?.name;

  it("has a valid recipient", () => {
    expect(RecipientSchema.safeParse(fixture.recipient).success).toBe(true);
  });

  it("has six valid ideas, two per category, all in budget", () => {
    expect(GiftListSchema.safeParse(fixture.ideas).success).toBe(true);
    expect(fixture.ideas).toHaveLength(6);
    for (const category of GIFT_CATEGORIES) {
      const count = fixture.ideas.filter(
        (gift) => gift.category === category,
      ).length;
      expect(count).toBeGreaterThanOrEqual(2);
    }
    for (const gift of fixture.ideas) {
      expect(fitsBudget(gift, fixture.recipient.budget)).toBe(true);
    }
  });

  it("has a valid transcript with the agreed shape", () => {
    expect(TranscriptSchema.safeParse(fixture.transcript).success).toBe(true);
    expect(fixture.transcript.map((entry) => entry.kind)).toEqual([
      "elf",
      "elf",
      "elf",
      "heckle",
      "elf",
      "cheers",
      "elf",
      "elf",
    ]);
  });

  it("runs round 1 as Bolt, Holly, Jinx and gives everyone a round 2 turn", () => {
    const speakers = turns.map((turn) => turn.elf);
    expect(speakers.slice(0, 3)).toEqual(["bolt", "holly", "jinx"]);
    expect([...speakers.slice(3)].sort()).toEqual(["bolt", "holly", "jinx"]);
  });

  it.each([0, 1, 2, 3, 4, 5])("turn %i follows the elf rules", (index) => {
    const turn = turns[index] as ElfEntry;
    const name = giftName(turn.championGiftId);
    expect(name).toBeDefined();
    expect(turn.text).toContain(name);
    expect(turn.targets).toBeDefined();
    expect(turn.targets).not.toBe(turn.elf);
    const rivalNames = NICKNAMES[turn.targets as ElfId];
    expect(rivalNames.some((rival) => turn.text.includes(rival))).toBe(true);
    expect(CHARACTERS[turn.elf].moods).toContain(turn.mood);
    expect(wordCount(turn.text)).toBeLessThanOrEqual(65);
  });

  it("has a stream per turn whose trailer parses and matches the turn", () => {
    expect(fixture.elfStreams).toHaveLength(6);
    fixture.elfStreams.forEach((stream, index) => {
      const turn = turns[index] as ElfEntry;
      const [text, trailer, extra] = stream.split(META_DELIMITER);
      expect(extra).toBeUndefined();
      expect(text?.trim()).toBe(turn.text);
      const meta = ElfMetaSchema.parse(JSON.parse(trailer ?? ""));
      expect(meta).toEqual({
        mood: turn.mood,
        championGiftId: turn.championGiftId,
        targets: turn.targets,
      });
    });
  });

  it("has a valid verdict that picks an in-budget idea", () => {
    expect(VerdictSchema.safeParse(fixture.verdict).success).toBe(true);
    const pick = fixture.ideas.find(
      (gift) => gift.id === fixture.verdict.pickGiftId,
    );
    expect(pick).toBeDefined();
    expect(fitsBudget(pick!, fixture.recipient.budget)).toBe(true);
    expect(fixture.verdict.crowdNote).toBeDefined();
  });

  it("contains no emoji", () => {
    for (const text of allStrings(fixture)) expect(text).not.toMatch(EMOJI);
  });
});

describe("fixtures overall", () => {
  it("uses each preset's recipient", () => {
    for (const id of PRESET_IDS) {
      expect(FIXTURES[id].recipient).toEqual(getPreset(id).recipient);
    }
  });

  it("uses gift ids that are unique across every fixture", () => {
    const ids = FIXTURE_IDS.flatMap((id) =>
      FIXTURES[id].ideas.map((gift) => gift.id),
    );
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("toElfStream", () => {
  it("leaves targets out of the trailer when the turn has none", () => {
    const stream = toElfStream({
      kind: "elf",
      elf: "jinx",
      text: "BORING.",
      mood: "sulking",
      championGiftId: "x",
    });
    expect(stream).toBe(
      `BORING.\n${META_DELIMITER}{"mood":"sulking","championGiftId":"x"}`,
    );
  });
});
