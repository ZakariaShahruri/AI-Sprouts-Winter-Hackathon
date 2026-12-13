import { describe, expect, it } from "vitest";

import { findMissingVariants, VARIANT_LAYERS } from "../../rig";
import { CHARACTER_MOODS } from "../../types";
import { HOLLY_RIG } from "./moods";

describe("Holly rig", () => {
  it("has exactly the moods from CHARACTERS.md", () => {
    expect(Object.keys(HOLLY_RIG.moods).sort()).toEqual(
      [...CHARACTER_MOODS.holly].sort(),
    );
  });

  it("defaults to neutral", () => {
    expect(HOLLY_RIG.defaultMood).toBe("neutral");
  });

  it("only points at drawings that exist", () => {
    expect(findMissingVariants(HOLLY_RIG)).toEqual([]);
  });

  it("gives every mood its own face, arms and prop", () => {
    // Visibly different at 96px means no two moods share these big layers.
    for (const layer of ["eyes", "mouth", "arms", "prop"] as const) {
      const used = Object.values(HOLLY_RIG.moods).map((mood) => mood[layer]);
      expect(new Set(used).size, layer).toBe(used.length);
    }
  });

  it("configures every variant layer for every mood", () => {
    for (const config of Object.values(HOLLY_RIG.moods)) {
      for (const layer of VARIANT_LAYERS) {
        expect(config).toHaveProperty(layer);
      }
    }
  });
});
