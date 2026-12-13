import { describe, expect, it } from "vitest";

import {
  charsIn,
  FAST_PACE,
  isFastPace,
  READING_PACE,
  readingHoldMs,
  remainingTurnMs,
  turnHoldMs,
  typingMs,
} from "@/lib/pacing";

describe("pacing", () => {
  it("is the reading pace unless the fast flag or a test run asks", () => {
    expect(isFastPace({ NODE_ENV: "production" })).toBe(false);
    expect(isFastPace({ NODE_ENV: "development" })).toBe(false);
    expect(isFastPace({ NEXT_PUBLIC_FAST_PACE: "0" })).toBe(false);
    expect(isFastPace({ NEXT_PUBLIC_FAST_PACE: "1" })).toBe(true);
    expect(isFastPace({ NODE_ENV: "test" })).toBe(true);
  });

  it("types at about 18 characters a second", () => {
    expect(typingMs(180, READING_PACE)).toBe(10000);
    expect(charsIn(1000, READING_PACE)).toBe(18);
    expect(charsIn(-5, READING_PACE)).toBe(0);
  });

  it("holds a typical turn for 10 to 18 seconds, beat included", () => {
    expect(turnHoldMs(180, READING_PACE)).toBe(11200);
    expect(turnHoldMs(270, READING_PACE)).toBe(16200);
  });

  it("clamps very short and very long turns", () => {
    expect(turnHoldMs(10, READING_PACE)).toBe(READING_PACE.minTurnMs);
    expect(turnHoldMs(2000, READING_PACE)).toBe(READING_PACE.maxTurnMs);
  });

  it("counts the hold from when the turn started", () => {
    expect(remainingTurnMs(180, 1000, 5000, READING_PACE)).toBe(7200);
    expect(remainingTurnMs(180, 1000, 60000, READING_PACE)).toBe(0);
  });

  it("scales verdict holds to the text, within limits", () => {
    expect(readingHoldMs(90, READING_PACE)).toBe(5000);
    expect(readingHoldMs(5, READING_PACE)).toBe(READING_PACE.minReadMs);
    expect(readingHoldMs(900, READING_PACE)).toBe(READING_PACE.maxReadMs);
  });

  it("keeps the fast pace near instant", () => {
    expect(turnHoldMs(270, FAST_PACE)).toBe(0);
    expect(readingHoldMs(270, FAST_PACE)).toBe(600);
  });
});
