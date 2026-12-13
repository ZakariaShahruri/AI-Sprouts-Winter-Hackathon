import { describe, expect, it } from "vitest";

import {
  fallbackPick,
  filterToBudget,
  fitsBudget,
  formatPrice,
} from "@/lib/budget";
import type { ElfId, Gift, TranscriptEntry } from "@/lib/schemas";

function gift(id: string, estimatedPrice: number): Gift {
  return {
    id,
    name: `Gift ${id}`,
    description: "A thing.",
    estimatedPrice,
    category: "useful",
    whyItFits: "Because.",
  };
}

function turn(elf: ElfId, championGiftId: string): TranscriptEntry {
  return {
    kind: "elf",
    elf,
    text: "Hear me out.",
    mood: "neutral",
    championGiftId,
  };
}

function cheers(bolt: number, holly: number, jinx: number): TranscriptEntry {
  return { kind: "cheers", tally: { bolt, holly, jinx } };
}

const cheap = gift("cheap", 10);
const middle = gift("middle", 25);
const pricey = gift("pricey", 60);
const gifts = [pricey, middle, cheap];

describe("fitsBudget", () => {
  it("allows a price equal to the budget", () => {
    expect(fitsBudget(middle, 25)).toBe(true);
    expect(fitsBudget(middle, 24.99)).toBe(false);
  });
});

describe("filterToBudget", () => {
  it("keeps only gifts within budget, in order", () => {
    expect(filterToBudget(gifts, 30)).toEqual([middle, cheap]);
    expect(filterToBudget(gifts, 5)).toEqual([]);
  });
});

describe("formatPrice", () => {
  it.each([
    [40, "$40"],
    [12.5, "$12.50"],
    [0.99, "$0.99"],
    [1200, "$1,200"],
  ])("formats %s as %s", (amount, expected) => {
    expect(formatPrice(amount)).toBe(expected);
  });
});

describe("fallbackPick", () => {
  it("returns undefined when nothing fits", () => {
    expect(fallbackPick(gifts, [turn("bolt", "cheap")], 5)).toBeUndefined();
    expect(fallbackPick([], [], 100)).toBeUndefined();
  });

  it("picks the cheapest in-budget gift when the transcript is empty", () => {
    expect(fallbackPick(gifts, [], 100)).toBe(cheap);
  });

  it("picks the gift with the most elves behind it", () => {
    const transcript = [
      turn("bolt", "middle"),
      turn("holly", "middle"),
      turn("jinx", "cheap"),
    ];
    expect(fallbackPick(gifts, transcript, 100)).toBe(middle);
  });

  it("counts cheers for the elves championing a gift", () => {
    const transcript = [
      turn("bolt", "middle"),
      turn("holly", "middle"),
      turn("jinx", "cheap"),
      cheers(0, 0, 5),
    ];
    expect(fallbackPick(gifts, transcript, 100)).toBe(cheap);
  });

  it("uses only the latest cheers tally", () => {
    const transcript = [
      turn("bolt", "middle"),
      turn("jinx", "cheap"),
      cheers(0, 0, 9),
      cheers(3, 0, 1),
    ];
    expect(fallbackPick(gifts, transcript, 100)).toBe(middle);
  });

  it("uses each elf's latest champion", () => {
    const transcript = [
      turn("bolt", "cheap"),
      turn("holly", "middle"),
      turn("bolt", "middle"),
    ];
    expect(fallbackPick(gifts, transcript, 100)).toBe(middle);
  });

  it("breaks ties with the cheaper gift", () => {
    const transcript = [turn("bolt", "middle"), turn("holly", "cheap")];
    expect(fallbackPick(gifts, transcript, 100)).toBe(cheap);
  });

  it("breaks a full tie with the earlier gift", () => {
    const twin = gift("twin", 10);
    expect(fallbackPick([cheap, twin], [], 100)).toBe(cheap);
  });

  it("ignores support for gifts over budget", () => {
    const transcript = [
      turn("bolt", "pricey"),
      turn("holly", "pricey"),
      turn("jinx", "middle"),
    ];
    expect(fallbackPick(gifts, transcript, 50)).toBe(middle);
  });

  it("ignores heckles and champions that are not in the list", () => {
    const transcript: TranscriptEntry[] = [
      { kind: "heckle", text: "Pick the cheap one!" },
      turn("bolt", "ghost"),
      turn("holly", "pricey"),
    ];
    expect(fallbackPick(gifts, transcript, 100)).toBe(pricey);
  });
});
