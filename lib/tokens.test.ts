import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { CHARACTER_IDS } from "@/lib/schemas";
import {
  CHARACTER_COLORS,
  LINE_HEIGHT_PX,
  MIN_CONTRAST,
  MOTION,
  RADII,
  ROLE_COLORS,
  TEXT_PAIRS,
  TYPE_SCALE,
  contrastRatio,
  isAllowedPair,
  relativeLuminance,
} from "@/lib/tokens";

const css = readFileSync(
  fileURLToPath(new URL("../app/globals.css", import.meta.url)),
  "utf8",
);

/** Reads `--name: value;` from globals.css. */
function cssVar(name: string): string | undefined {
  const match = new RegExp(`--${name}:\\s*([^;]+);`).exec(css);
  return match?.[1]?.trim();
}

function remToPx(value: string | undefined): number {
  const match = /^([\d.]+)rem$/.exec(value ?? "");
  if (!match) throw new Error(`Not a rem value: ${value}`);
  return Number(match[1]) * 16;
}

describe("contrastRatio", () => {
  it("matches the WCAG reference values", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrastRatio("#FFFFFF", "#FFFFFF")).toBe(1);
    expect(contrastRatio("#777777", "#FFFFFF")).toBeCloseTo(4.48, 2);
  });

  it("is symmetric", () => {
    expect(contrastRatio("#3B2416", "#F3ECD9")).toBe(
      contrastRatio("#F3ECD9", "#3B2416"),
    );
  });

  it("rejects anything but #RRGGBB", () => {
    expect(() => relativeLuminance("#fff")).toThrow(/RRGGBB/);
    expect(() => relativeLuminance("red")).toThrow(/RRGGBB/);
  });
});

describe("allowed text/background pairs", () => {
  it.each(TEXT_PAIRS.map((pair) => [pair.label, pair] as const))(
    "%s meets its contrast minimum",
    (_label, pair) => {
      expect(contrastRatio(pair.fg, pair.bg)).toBeGreaterThanOrEqual(
        MIN_CONTRAST[pair.use],
      );
    },
  );

  it("holds the debate record and the verdict gift name to 7:1", () => {
    expect(MIN_CONTRAST.record).toBe(7);
    expect(isAllowedPair(ROLE_COLORS.ink, ROLE_COLORS["surface-paper"])).toBe(
      true,
    );
    const record = TEXT_PAIRS.filter((pair) => pair.use === "record");
    for (const id of CHARACTER_IDS) {
      expect(record.some((pair) => pair.fg === CHARACTER_COLORS[id].ink)).toBe(
        true,
      );
    }
  });

  it("covers paper and brass text on every character plate", () => {
    for (const id of CHARACTER_IDS) {
      const { plate } = CHARACTER_COLORS[id];
      expect(isAllowedPair(ROLE_COLORS["surface-paper"], plate)).toBe(true);
      expect(isAllowedPair(ROLE_COLORS["brass-bright"], plate)).toBe(true);
    }
  });

  it("never allows long text on wood, only labels and display", () => {
    const onWood = TEXT_PAIRS.filter(
      (pair) => pair.bg === ROLE_COLORS["surface-wood"],
    );
    expect(onWood.some((pair) => pair.use === "record")).toBe(false);
    expect(isAllowedPair(ROLE_COLORS.ink, ROLE_COLORS["surface-wood"])).toBe(
      false,
    );
  });

  it("rejects pairs that are not listed", () => {
    expect(isAllowedPair(ROLE_COLORS.rule, ROLE_COLORS["surface-paper"])).toBe(
      false,
    );
  });
});

describe("character colours", () => {
  it("keeps every figure readable as a shape on wood, paper and its plate", () => {
    for (const id of CHARACTER_IDS) {
      const { figure, plate } = CHARACTER_COLORS[id];
      for (const bg of [
        ROLE_COLORS["surface-wood"],
        ROLE_COLORS["surface-paper"],
        plate,
      ]) {
        expect(contrastRatio(figure, bg), `${id} on ${bg}`).toBeGreaterThan(
          2.99,
        );
      }
    }
  });

  it("gives each character a distinct figure hue", () => {
    const figures = CHARACTER_IDS.map((id) => CHARACTER_COLORS[id].figure);
    expect(new Set(figures).size).toBe(figures.length);
  });
});

describe("globals.css matches lib/tokens.ts", () => {
  it.each(Object.entries(ROLE_COLORS))("role colour %s", (name, hex) => {
    expect(cssVar(`color-${name}`)?.toUpperCase()).toBe(hex);
  });

  it.each(CHARACTER_IDS)("character colours for %s", (id) => {
    for (const [role, hex] of Object.entries(CHARACTER_COLORS[id])) {
      expect(cssVar(`color-${id}-${role}`)?.toUpperCase(), role).toBe(hex);
    }
  });

  it.each(Object.entries(TYPE_SCALE))("type size %s", (name, px) => {
    expect(remToPx(cssVar(`text-${name}`))).toBe(px);
  });

  it("ruled line height, radii and motion", () => {
    expect(remToPx(cssVar("spacing-line"))).toBe(LINE_HEIGHT_PX);
    for (const [name, value] of Object.entries(RADII)) {
      expect(cssVar(`radius-${name}`)).toBe(value);
    }
    for (const [name, value] of Object.entries(MOTION)) {
      expect(cssVar(name)).toBe(value);
    }
  });
});

describe("type scale", () => {
  it("keeps body text at 18px and the record at 20px", () => {
    expect(TYPE_SCALE.body).toBeGreaterThanOrEqual(18);
    expect(TYPE_SCALE.record).toBe(20);
    expect(TYPE_SCALE.speaker).toBeGreaterThanOrEqual(20);
  });

  it("has nothing under 14px and caps labels of at least 13px", () => {
    for (const px of Object.values(TYPE_SCALE)) {
      expect(px).toBeGreaterThanOrEqual(14);
    }
    expect(TYPE_SCALE.label).toBeGreaterThanOrEqual(13);
  });

  it("puts record text on the ruled line", () => {
    expect(remToPx(cssVar("text-record--line-height"))).toBe(LINE_HEIGHT_PX);
    expect(remToPx(cssVar("text-body--line-height"))).toBe(LINE_HEIGHT_PX);
    expect(LINE_HEIGHT_PX % 8).toBe(0);
  });

  it("zeroes durations for reduced motion", () => {
    const reduced =
      /prefers-reduced-motion: reduce\)\s*\{([\s\S]*?)\}\s*\}/.exec(css)?.[1];
    for (const name of ["dur-fast", "dur-base", "dur-verdict"]) {
      expect(reduced).toContain(`--${name}: 0ms`);
    }
  });
});
