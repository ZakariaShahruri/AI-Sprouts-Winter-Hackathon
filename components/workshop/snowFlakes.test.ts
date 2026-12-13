import { describe, expect, it } from "vitest";

import { FLAKE_COUNT, makeSnowFlakes } from "@/components/workshop/snowFlakes";

describe("makeSnowFlakes", () => {
  it("makes between 30 and 40 flakes by default", () => {
    expect(FLAKE_COUNT).toBeGreaterThanOrEqual(30);
    expect(FLAKE_COUNT).toBeLessThanOrEqual(40);
    expect(makeSnowFlakes()).toHaveLength(FLAKE_COUNT);
  });

  it("draws the same sky every time, so server and client agree", () => {
    expect(makeSnowFlakes()).toEqual(makeSnowFlakes());
  });

  it("keeps flakes small, faint, slow and on screen", () => {
    for (const flake of makeSnowFlakes()) {
      expect(flake.left).toBeGreaterThanOrEqual(0);
      expect(flake.left).toBeLessThanOrEqual(100);
      expect(flake.size).toBeLessThanOrEqual(6);
      expect(flake.opacity).toBeLessThanOrEqual(0.6);
      expect(flake.duration).toBeGreaterThanOrEqual(14);
      expect(flake.delay).toBeLessThanOrEqual(0);
    }
  });
});
