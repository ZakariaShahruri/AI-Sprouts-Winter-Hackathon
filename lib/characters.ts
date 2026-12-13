import {
  BOLT_MOODS,
  HOLLY_MOODS,
  JINX_MOODS,
  SANTA_MOODS,
  type CharacterId,
  type ElfId,
  type MoodFor,
} from "@/lib/schemas";

/**
 * UI-facing data for each character: names, colours, moods and voices.
 * Prompt text lives in lib/prompts/, not here.
 */

export type HexColor = `#${string}`;

/** Browser speech settings. pitch is 0 to 2, rate 0.1 to 10, both default 1. */
export type Voice = { pitch: number; rate: number };

export type Character<C extends CharacterId = CharacterId> = {
  id: C;
  name: string;
  title: string;
  philosophy: string;
  colors: { primary: HexColor; accent: HexColor };
  moods: readonly MoodFor<C>[];
  defaultMood: MoodFor<C>;
  voice: Voice;
};

export const BOLT: Character<"bolt"> = {
  id: "bolt",
  name: "Bolt",
  title: "the practical elf",
  philosophy: "A gift is a tool for a better life.",
  colors: { primary: "#2F8F5B", accent: "#B8913A" },
  moods: BOLT_MOODS,
  defaultMood: "neutral",
  voice: { pitch: 0.85, rate: 1.1 },
};

export const HOLLY: Character<"holly"> = {
  id: "holly",
  name: "Holly",
  title: "the sentimental elf",
  philosophy: "A gift is a memory you can hold.",
  colors: { primary: "#D9496F", accent: "#F3ECD9" },
  moods: HOLLY_MOODS,
  defaultMood: "neutral",
  voice: { pitch: 1.3, rate: 0.9 },
};

export const JINX: Character<"jinx"> = {
  id: "jinx",
  name: "Jinx",
  title: "the chaotic elf",
  philosophy: "A gift should make the room gasp.",
  colors: { primary: "#9D5CF0", accent: "#E8B923" },
  moods: JINX_MOODS,
  defaultMood: "neutral",
  voice: { pitch: 1.6, rate: 1.25 },
};

export const SANTA: Character<"santa"> = {
  id: "santa",
  name: "Santa",
  title: "the judge",
  philosophy: "The best gift is useful, meaningful, fun and fits the budget.",
  colors: { primary: "#E8323A", accent: "#E2C47A" },
  moods: SANTA_MOODS,
  defaultMood: "pondering",
  voice: { pitch: 0.6, rate: 0.8 },
};

export const CHARACTERS: { readonly [C in CharacterId]: Character<C> } = {
  bolt: BOLT,
  holly: HOLLY,
  jinx: JINX,
  santa: SANTA,
};

/** Round 1 speaking order. */
export const ELF_ORDER: readonly ElfId[] = ["bolt", "holly", "jinx"];

export function getCharacter<C extends CharacterId>(id: C): Character<C> {
  return CHARACTERS[id];
}
