import { describe, expect, it } from "vitest";

import { CHARACTERS, ELF_ORDER, getCharacter } from "@/lib/characters";
import { CHARACTER_IDS, ELF_IDS, isMoodFor, MOOD_SCHEMAS } from "@/lib/schemas";
import { CHARACTER_COLORS } from "@/lib/tokens";

const HEX = /^#[0-9A-Fa-f]{6}$/;

describe("CHARACTERS", () => {
  it.each(CHARACTER_IDS)("%s has a matching id and a name", (id) => {
    const character = getCharacter(id);
    expect(character.id).toBe(id);
    expect(character.name.length).toBeGreaterThan(0);
    expect(character.title.length).toBeGreaterThan(0);
    expect(character.philosophy.length).toBeGreaterThan(0);
  });

  it.each(CHARACTER_IDS)("every mood for %s is valid for it", (id) => {
    const character = CHARACTERS[id];
    expect(character.moods.length).toBeGreaterThanOrEqual(4);
    for (const mood of character.moods) {
      expect(MOOD_SCHEMAS[id].safeParse(mood).success).toBe(true);
    }
    expect(isMoodFor(id, character.defaultMood)).toBe(true);
    expect(character.moods).toContain(character.defaultMood);
  });

  it.each(CHARACTER_IDS)("%s has valid hex colours", (id) => {
    const { primary, accent } = CHARACTERS[id].colors;
    expect(primary).toMatch(HEX);
    expect(accent).toMatch(HEX);
  });

  it.each(CHARACTER_IDS)("%s has a voice in the browser's range", (id) => {
    const { pitch, rate } = CHARACTERS[id].voice;
    expect(pitch).toBeGreaterThan(0);
    expect(pitch).toBeLessThanOrEqual(2);
    expect(rate).toBeGreaterThanOrEqual(0.1);
    expect(rate).toBeLessThanOrEqual(10);
  });

  it("gives Santa the lowest, slowest voice", () => {
    const santa = CHARACTERS.santa.voice;
    for (const elf of ELF_IDS) {
      expect(santa.pitch).toBeLessThan(CHARACTERS[elf].voice.pitch);
      expect(santa.rate).toBeLessThan(CHARACTERS[elf].voice.rate);
    }
  });

  it("uses the figure and accent colours from the design tokens", () => {
    for (const id of CHARACTER_IDS) {
      const { figure, accent } = CHARACTER_COLORS[id];
      expect(CHARACTERS[id].colors).toEqual({ primary: figure, accent });
    }
  });
});

describe("ELF_ORDER", () => {
  it("is Bolt, Holly, Jinx", () => {
    expect(ELF_ORDER).toEqual(["bolt", "holly", "jinx"]);
  });
});
