import { describe, expect, it } from "vitest";

import { deckle } from "./deckle";

describe("deckle", () => {
  it("returns a polygon clip-path", () => {
    expect(deckle(3)).toMatch(/^polygon\(.+\)$/);
  });

  it("is deterministic per seed and differs between seeds", () => {
    expect(deckle(7)).toBe(deckle(7));
    expect(deckle(7)).not.toBe(deckle(8));
  });

  it("has one point per tooth on every edge", () => {
    const points = deckle(1, { teeth: 10, sideTeeth: 4 }).split(", ");
    expect(points).toHaveLength(11 + 3 + 11 + 3);
  });

  it("never tears deeper than the depth", () => {
    const depths = [...deckle(42, { depth: 5 }).matchAll(/([\d.]+)px/g)].map(
      (match) => Number(match[1]),
    );
    expect(depths.length).toBeGreaterThan(0);
    for (const value of depths) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(5);
    }
  });
});
