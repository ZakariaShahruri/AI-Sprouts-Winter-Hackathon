import { describe, expect, it } from "vitest";

import { encodeQr, formatBits, reedSolomon } from "@/lib/live/qr";

describe("qr encoder", () => {
  it("matches the known format bits for level L, mask 0", () => {
    expect(formatBits(0)).toBe(0b111011111000100);
  });

  it("makes the Reed-Solomon codeword divisible by its generator", () => {
    // The classic "HELLO WORLD" 1-M example uses 10 ecc bytes.
    const data = [
      32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17,
    ];
    expect(reedSolomon(data, 10)).toEqual([
      196, 35, 39, 119, 235, 215, 231, 226, 93, 23,
    ]);
  });

  it("picks a size from the text length", () => {
    expect(encodeQr("hi")?.length).toBe(21);
    expect(encodeQr("x".repeat(40))?.length).toBe(29);
    expect(encodeQr("x".repeat(200))).toBeUndefined();
  });

  it("draws the three finder patterns", () => {
    const grid = encodeQr("https://example.com/gallery/abc")!;
    const n = grid.length;
    for (const [x, y] of [
      [0, 0],
      [n - 7, 0],
      [0, n - 7],
    ] as const) {
      expect(grid[y]![x]).toBe(true);
      expect(grid[y + 3]![x + 3]).toBe(true);
      expect(grid[y + 1]![x + 1]).toBe(false);
    }
  });
});
