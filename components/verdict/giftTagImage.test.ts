import { describe, expect, it } from "vitest";

import {
  drawGiftTag,
  giftTagFileName,
  TAG_WIDTH,
  wrapText,
  type GiftTagImage,
  type TagCanvas,
  type TagContext,
} from "@/components/verdict/giftTagImage";
import { ROLE_COLORS } from "@/lib/tokens";

const TAG: GiftTagImage = {
  recipientName: "Walt",
  giftName: "A brass telescope",
  poem: ["Line one", "Line two", "Line three", "Line four"],
  toLabel: "To",
  byOrder: "By order of Santa",
  signOff: "From Santa's Workshop",
};

type Call = { text: string; font: string; color: string };

function fakeCanvas() {
  const texts: Call[] = [];
  const fills: string[] = [];
  let contexts = 0;
  const canvas: TagCanvas = {
    width: 0,
    height: 0,
    getContext: () => {
      contexts += 1;
      const ctx = {
        fillStyle: "",
        strokeStyle: "",
        lineWidth: 1,
        font: "",
        textAlign: "start",
        textBaseline: "alphabetic",
        fillRect: () => fills.push(String(ctx.fillStyle)),
        strokeRect: () => {},
        beginPath: () => {},
        arc: () => {},
        fill: () => fills.push(String(ctx.fillStyle)),
        stroke: () => {},
        fillText: (text: string) =>
          texts.push({ text, font: ctx.font, color: String(ctx.fillStyle) }),
        measureText: (text: string) => ({ width: text.length * 20 }),
      };
      return ctx as unknown as TagContext;
    },
  };
  return { canvas, texts, fills, contexts: () => contexts };
}

describe("giftTagFileName", () => {
  it("names the file after the recipient", () => {
    expect(giftTagFileName("Walt")).toBe("gift-tag-walt.png");
    expect(giftTagFileName("  Zoë O'Brien ")).toBe("gift-tag-zoe-o-brien.png");
  });

  it("falls back to a plain name when nothing usable is left", () => {
    expect(giftTagFileName("!!!")).toBe("gift-tag.png");
  });
});

describe("wrapText", () => {
  const ctx = { measureText: (text: string) => ({ width: text.length * 10 }) };

  it("breaks between words to fit the width", () => {
    expect(wrapText(ctx as unknown as TagContext, "aaa bbb ccc", 75)).toEqual([
      "aaa bbb",
      "ccc",
    ]);
  });

  it("keeps a single long word on its own line", () => {
    expect(wrapText(ctx as unknown as TagContext, "abcdefghij", 50)).toEqual([
      "abcdefghij",
    ]);
  });
});

describe("drawGiftTag", () => {
  it("draws the recipient, gift, poem, order and sign-off in order", () => {
    const { canvas, texts } = fakeCanvas();
    expect(drawGiftTag(canvas, TAG)).toBe(true);
    expect(texts.map((call) => call.text)).toEqual([
      "To Walt",
      "A brass telescope",
      ...TAG.poem,
      "BY ORDER OF SANTA",
      "From Santa's Workshop",
    ]);
  });

  it("paints on paper in token colours, poem in italic", () => {
    const { canvas, texts, fills } = fakeCanvas();
    drawGiftTag(canvas, TAG, { display: "Fell", body: "Spectral" });
    expect(fills[0]).toBe(ROLE_COLORS["surface-paper"]);
    const palette = Object.values(ROLE_COLORS) as string[];
    for (const call of texts) expect(palette).toContain(call.color);
    const poem = texts.find((call) => call.text === "Line one");
    expect(poem?.font).toMatch(/^italic .* Fell$/);
  });

  it("grows taller when the text wraps", () => {
    const short = fakeCanvas();
    drawGiftTag(short.canvas, TAG);
    const long = fakeCanvas();
    drawGiftTag(long.canvas, {
      ...TAG,
      giftName: "A very long gift name that will certainly need to wrap",
    });
    expect(short.canvas.width).toBe(TAG_WIDTH);
    expect(long.canvas.height).toBeGreaterThan(short.canvas.height);
  });

  it("returns false without a 2D context", () => {
    const canvas: TagCanvas = { width: 0, height: 0, getContext: () => null };
    expect(drawGiftTag(canvas, TAG)).toBe(false);
  });
});
