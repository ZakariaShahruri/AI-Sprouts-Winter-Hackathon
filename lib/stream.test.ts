import { describe, expect, it } from "vitest";

import { waltFixture } from "@/lib/fixtures/walt";
import { ELF_TEXT_MAX, META_DELIMITER } from "@/lib/schemas";

import { capText, createElfStreamSplitter, guessChampion } from "./stream";

const gifts = waltFixture.ideas;
const line = "Let's be sensible. The Lap Desk for Crosswords wins.";
const meta = {
  mood: "smug",
  championGiftId: "walt-lap-desk",
  targets: "holly",
};
const full = `${line}\n${META_DELIMITER}${JSON.stringify(meta)}`;

function run(chunks: string[], elf: "bolt" | "holly" | "jinx" = "bolt") {
  const splitter = createElfStreamSplitter({ elf, gifts });
  const shown = chunks.map((chunk) => splitter.push(chunk));
  return { shown, result: splitter.finish() };
}

describe("createElfStreamSplitter", () => {
  it("splits a whole stream into text and meta", () => {
    const { result } = run([full]);
    expect(result).toEqual({ text: line, meta, usedFallback: false });
  });

  it("never shows any part of the delimiter, at every split point", () => {
    for (let at = 0; at <= full.length; at++) {
      const { shown, result } = run([full.slice(0, at), full.slice(at)]);
      for (const text of shown) {
        expect(text).not.toContain("<");
        expect(`${line}\n`.startsWith(text)).toBe(true);
      }
      expect(result.text).toBe(line);
      expect(result.meta).toEqual(meta);
    }
  });

  it("handles one character at a time", () => {
    const { shown, result } = run([...full]);
    expect(shown.every((text) => !text.includes("<"))).toBe(true);
    expect(shown.at(-1)).toBe(line + "\n");
    expect(result.meta).toEqual(meta);
  });

  it("shows text that only looks like the start of the marker once it isn't", () => {
    const splitter = createElfStreamSplitter({ elf: "jinx", gifts });
    expect(splitter.push("Boom <<")).toBe("Boom ");
    expect(splitter.push(" kaboom")).toBe("Boom << kaboom");
  });

  it("uses a neutral mood and guesses the champion when the trailer is missing", () => {
    const { result } = run([line]);
    expect(result.meta).toEqual({
      mood: "neutral",
      championGiftId: "walt-lap-desk",
    });
    expect(result.usedFallback).toBe(true);
  });

  it("falls back to the first gift when no gift is named", () => {
    const { result } = run(["Hmm. Interesting choices all round."]);
    expect(result.meta.championGiftId).toBe(gifts[0]!.id);
  });

  it("drops a half delimiter left at the end of a cut stream", () => {
    const { result } = run([`${line}\n<<<MET`]);
    expect(result.text).toBe(line);
    expect(result.meta.mood).toBe("neutral");
  });

  it("falls back on broken JSON", () => {
    const { result } = run([`${line}${META_DELIMITER}{"mood":"smug",`]);
    expect(result.text).toBe(line);
    expect(result.meta).toEqual({
      mood: "neutral",
      championGiftId: "walt-lap-desk",
    });
    expect(result.usedFallback).toBe(true);
  });

  it("replaces a mood that belongs to another elf", () => {
    const wrong = { ...meta, mood: "swooning" };
    const { result } = run([
      `${line}${META_DELIMITER}${JSON.stringify(wrong)}`,
    ]);
    expect(result.meta.mood).toBe("neutral");
    expect(result.meta.championGiftId).toBe("walt-lap-desk");
    expect(result.usedFallback).toBe(true);
  });

  it("replaces a champion that is not one of the gifts", () => {
    const wrong = { mood: "smug", championGiftId: "made-up" };
    const { result } = run([
      `${line}${META_DELIMITER}${JSON.stringify(wrong)}`,
    ]);
    expect(result.meta).toEqual({
      mood: "smug",
      championGiftId: "walt-lap-desk",
    });
  });

  it("drops a target that is the elf itself or not an elf", () => {
    for (const targets of ["bolt", "santa", 3]) {
      const trailer = JSON.stringify({ ...meta, targets });
      const { result } = run([`${line}${META_DELIMITER}${trailer}`]);
      expect(result.meta).not.toHaveProperty("targets");
    }
  });

  it("accepts a marker without the closing brackets", () => {
    const { result } = run([`${line}\n<<<META ${JSON.stringify(meta)}`]);
    expect(result).toEqual({ text: line, meta, usedFallback: false });
  });

  it("returns empty text for an empty stream", () => {
    const { result } = run([]);
    expect(result.text).toBe("");
    expect(result.meta.mood).toBe("neutral");
  });

  it("returns empty text for a stream that is only a trailer", () => {
    const { result } = run([`${META_DELIMITER}${JSON.stringify(meta)}`]);
    expect(result.text).toBe("");
    expect(result.meta).toEqual(meta);
  });

  it("trims text over the limit, while streaming and at the end", () => {
    const long = "word ".repeat(200);
    const { shown, result } = run([long, META_DELIMITER, JSON.stringify(meta)]);
    expect(shown[0]!.length).toBeLessThanOrEqual(ELF_TEXT_MAX);
    expect(result.text.length).toBeLessThanOrEqual(ELF_TEXT_MAX);
    expect(result.text.endsWith("…")).toBe(true);
    expect(result.meta).toEqual(meta);
  });
});

describe("capText", () => {
  it("leaves short text alone", () => {
    expect(capText("short")).toBe("short");
  });

  it("cuts a long unbroken string at the limit", () => {
    const capped = capText("x".repeat(ELF_TEXT_MAX + 50));
    expect(capped).toHaveLength(ELF_TEXT_MAX);
  });
});

describe("guessChampion", () => {
  it("picks the most-named gift, ties going to the last named", () => {
    const text =
      "The Pun-a-Day Bird Calendar is cute, but my pick is the Lap Desk for Crosswords.";
    expect(guessChampion(text, { gifts })).toBe("walt-lap-desk");
    const twice =
      "Winter Birding Journal! Lap Desk for Crosswords? No. Winter Birding Journal.";
    expect(guessChampion(twice, { gifts })).toBe("walt-journal");
  });

  it("uses the previous champion before the first gift", () => {
    expect(
      guessChampion("No names here", {
        gifts,
        previousChampionId: "walt-journal",
      }),
    ).toBe("walt-journal");
  });
});
