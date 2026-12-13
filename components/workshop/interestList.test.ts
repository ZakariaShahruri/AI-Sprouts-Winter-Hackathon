import { describe, expect, it } from "vitest";

import { INTEREST_LENGTH_MAX, INTERESTS_MAX } from "@/lib/schemas";

import { addInterests, splitOnCommas } from "./interestList";

describe("addInterests", () => {
  it("trims entries and skips blanks", () => {
    expect(addInterests([], ["  chess ", "   ", ""])).toEqual({
      interests: ["chess"],
      overLimit: false,
    });
  });

  it("drops case-insensitive duplicates, including within one batch", () => {
    expect(addInterests(["Chess"], ["chess", "tea", "TEA"]).interests).toEqual([
      "Chess",
      "tea",
    ]);
  });

  it("stops at the limit and says so", () => {
    const full = Array.from({ length: INTERESTS_MAX }, (_, i) => `thing ${i}`);
    const result = addInterests(full, ["one more"]);
    expect(result.interests).toEqual(full);
    expect(result.overLimit).toBe(true);
  });

  it("cuts an entry to the length limit", () => {
    const long = "x".repeat(INTEREST_LENGTH_MAX + 10);
    expect(addInterests([], [long]).interests[0]).toHaveLength(
      INTEREST_LENGTH_MAX,
    );
  });

  it("does not change the list it was given", () => {
    const current = ["chess"];
    addInterests(current, ["tea"]);
    expect(current).toEqual(["chess"]);
  });
});

describe("splitOnCommas", () => {
  it("keeps the text after the last comma as the draft", () => {
    expect(splitOnCommas("chess, tea,jam")).toEqual({
      complete: ["chess", " tea"],
      rest: "jam",
    });
  });

  it("returns no complete entries without a comma", () => {
    expect(splitOnCommas("chess")).toEqual({ complete: [], rest: "chess" });
  });
});
