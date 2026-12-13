import { describe, expect, it } from "vitest";

import { findMissingVariants, VARIANT_LAYERS } from "../../rig";
import { CHARACTER_MOODS } from "../../types";
import { JINX_RIG } from "./moods";

describe("Jinx rig", () => {
  it("has exactly the moods from CHARACTERS.md", () => {
    expect(Object.keys(JINX_RIG.moods).sort()).toEqual(
      [...CHARACTER_MOODS.jinx].sort(),
    );
  });

  it("defaults to neutral", () => {
    expect(JINX_RIG.defaultMood).toBe("neutral");
  });

  it("only points at drawings that exist", () => {
    expect(findMissingVariants(JINX_RIG)).toEqual([]);
  });

  it("gives every mood its own face, arms and prop", () => {
    // Visibly different at 96px means no two moods share these big layers.
    for (const layer of ["eyes", "mouth", "arms", "prop"] as const) {
      const used = Object.values(JINX_RIG.moods).map((mood) => mood[layer]);
      expect(new Set(used).size, layer).toBe(used.length);
    }
  });

  it("configures every variant layer for every mood", () => {
    for (const config of Object.values(JINX_RIG.moods)) {
      for (const layer of VARIANT_LAYERS) {
        expect(config).toHaveProperty(layer);
      }
    }
  });
});
