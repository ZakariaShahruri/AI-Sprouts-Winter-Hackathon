import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  getRivalryCounts,
  hasAnyWins,
  parseCounts,
  recordWins,
  RIVALRY_KEY,
  subscribeRivalry,
  winnersOf,
} from "@/lib/rivalry";
import type { TranscriptEntry } from "@/lib/schemas";

const elfEntry = (elf: string, gift: string) =>
  ({
    kind: "elf",
    elf,
    championGiftId: gift,
    mood: "x",
    text: "t",
  }) as unknown as TranscriptEntry;

describe("rivalry", () => {
  beforeEach(() => localStorage.clear());

  it("starts at zero and survives junk storage", () => {
    expect(hasAnyWins(getRivalryCounts())).toBe(false);
    localStorage.setItem(RIVALRY_KEY, "{nope");
    expect(getRivalryCounts()).toEqual({ bolt: 0, holly: 0, jinx: 0 });
    expect(parseCounts('{"bolt":-1}')).toEqual({ bolt: 0, holly: 0, jinx: 0 });
  });

  it("records a win for each winner and notifies", () => {
    const listener = vi.fn();
    const off = subscribeRivalry(listener);
    recordWins(["bolt", "jinx"]);
    recordWins(["bolt"]);
    expect(getRivalryCounts()).toEqual({ bolt: 2, holly: 0, jinx: 1 });
    expect(listener).toHaveBeenCalledTimes(2);
    expect(getRivalryCounts()).toBe(getRivalryCounts());
    off();
  });

  it("ignores an empty winner list", () => {
    recordWins([]);
    expect(localStorage.getItem(RIVALRY_KEY)).toBeNull();
  });

  it("counts every elf whose latest champion is the pick", () => {
    const transcript = [
      elfEntry("bolt", "a"),
      elfEntry("holly", "b"),
      elfEntry("jinx", "b"),
      elfEntry("bolt", "b"),
    ];
    expect(winnersOf(transcript, "b")).toEqual(["bolt", "holly", "jinx"]);
    expect(winnersOf(transcript, "a")).toEqual([]);
  });
});
