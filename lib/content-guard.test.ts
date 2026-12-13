import { describe, expect, it } from "vitest";

import { allFamilyFriendly, isFamilyFriendly } from "./content-guard";

describe("isFamilyFriendly", () => {
  it.each([
    "Pair of Tits Birdwatching Socks",
    "A blue-footed booby plush",
    "Woodcock feeder",
    "Wine-of-the-month box",
    "A pocket knife for whittling",
  ])("blocks %s", (text) => {
    expect(isFamilyFriendly(text)).toBe(false);
  });

  it.each([
    "Large-Print Crossword Book",
    "The Impeckable Pun Trophy",
    "Title belt for the best birder",
    "Classic board game night",
    "Sunglasses for the beach",
    "Cassette tape of birdsong",
  ])("allows %s", (text) => {
    expect(isFamilyFriendly(text)).toBe(true);
  });
});

describe("allFamilyFriendly", () => {
  it("fails if any piece fails", () => {
    expect(allFamilyFriendly(["fine", "a tit feeder"])).toBe(false);
    expect(allFamilyFriendly(["fine", "also fine"])).toBe(true);
  });
});
