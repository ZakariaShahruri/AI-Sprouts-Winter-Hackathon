import { describe, expect, it } from "vitest";

import { findMissingVariants, VARIANT_LAYERS } from "../../rig";
import { CHARACTER_MOODS } from "../../types";
import { SANTA_RIG } from "./moods";

describe("Santa rig", () => {
  it("has exactly the moods from CHARACTERS.md", () => {
    expect(Object.keys(SANTA_RIG.moods).sort()).toEqual(
      [...CHARACTER_MOODS.santa].sort(),
    );
  });

  it("defaults to pondering", () => {
    expect(SANTA_RIG.defaultMood).toBe("pondering");
  });

  it("only points at drawings that exist", () => {
    expect(findMissingVariants(SANTA_RIG)).toEqual([]);
  });

  it("gives every mood its own face and arms", () => {
    for (const layer of ["eyes", "brows", "mouth", "arms"] as const) {
      const used = Object.values(SANTA_RIG.moods).map((mood) => mood[layer]);
      expect(new Set(used).size, layer).toBe(used.length);
    }
  });

  it("rests the gavel to ponder or chuckle, raises it in delight and readies it when stern", () => {
    const { pondering, amused, delighted, stern } = SANTA_RIG.moods;
    expect(pondering?.prop).toBe("resting");
    expect(amused?.prop).toBe("resting");
    expect(delighted?.prop).toBe("raised");
    expect(stern?.prop).toBe("ready");
  });

  it("keeps the head still while a hand is on the beard", () => {
    expect(SANTA_RIG.moods.pondering?.fx).toBe("beard-hand");
    expect(SANTA_RIG.moods.pondering?.head).toBeUndefined();
  });

  it("configures every variant layer for every mood", () => {
    for (const config of Object.values(SANTA_RIG.moods)) {
      for (const layer of VARIANT_LAYERS) {
        expect(config).toHaveProperty(layer);
      }
    }
  });
});
