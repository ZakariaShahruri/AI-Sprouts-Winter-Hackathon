/**
 * The Courtroom design tokens as typed constants. app/globals.css holds the
 * same values as Tailwind @theme variables; lib/tokens.test.ts checks the two
 * match.
 *
 * RULE: a text/background pair that is not in TEXT_PAIRS is not allowed.
 * To put a colour on a new background, add the pair here first and let the
 * contrast test pass. Long text never sits on wood: wood takes only short
 * brass labels of 16px or more.
 */

import type { CharacterId } from "@/lib/schemas";

export type Hex = `#${string}`;

/** Colours named by role. Tailwind: bg-surface-paper, text-ink and so on. */
export const ROLE_COLORS = {
  "surface-wood": "#3B2416",
  "surface-bench": "#5A2E1C",
  "surface-paper": "#F3ECD9",
  ink: "#1E1A16",
  "ink-muted": "#5C4A3A",
  rule: "#B9CBD9",
  margin: "#B3413A",
  brass: "#B8913A",
  "brass-bright": "#E2C47A",
  seal: "#A3172B",
} as const satisfies Record<string, Hex>;

export type RoleColor = keyof typeof ROLE_COLORS;

export type CharacterPalette = {
  /** Name and accents on paper. */
  ink: Hex;
  /** The bench or nameplate behind them. Takes paper or brass-bright text. */
  plate: Hex;
  /** Main colour of their avatar's clothes. Bright on wood, paper and plate. */
  figure: Hex;
  /** Trim colour on the avatar. Mirrors lib/characters.ts. */
  accent: Hex;
};

/** Tailwind: text-bolt-ink, bg-bolt-plate, fill-bolt-figure and so on. */
export const CHARACTER_COLORS = {
  bolt: {
    ink: "#185236",
    plate: "#0F3322",
    figure: "#2F8F5B",
    accent: "#B8913A",
  },
  holly: {
    ink: "#8E2433",
    plate: "#561422",
    figure: "#D9496F",
    accent: "#F3ECD9",
  },
  jinx: {
    ink: "#5A2A7A",
    plate: "#2A1640",
    figure: "#9D5CF0",
    accent: "#E8B923",
  },
  santa: {
    ink: "#7A1020",
    plate: "#4A0C16",
    figure: "#E8323A",
    accent: "#E2C47A",
  },
} as const satisfies Record<CharacterId, CharacterPalette>;

/**
 * What a pair is used for, and so the contrast it needs:
 * record 7:1 (debate record, verdict gift name), text 4.5:1 (AA),
 * display 3:1 (display text over 24px), graphic 3:1 (shapes, WCAG 1.4.11).
 */
export type PairUse = "record" | "text" | "display" | "graphic";

export const MIN_CONTRAST: Record<PairUse, number> = {
  record: 7,
  text: 4.5,
  display: 3,
  graphic: 3,
};

export type ColorPair = {
  fg: Hex;
  bg: Hex;
  use: PairUse;
  /** Human name, e.g. "ink on paper". */
  label: string;
};

const R = ROLE_COLORS;

function characterPairs(id: CharacterId): ColorPair[] {
  const c = CHARACTER_COLORS[id];
  return [
    {
      fg: c.ink,
      bg: R["surface-paper"],
      use: "record",
      label: `${id} ink on paper`,
    },
    {
      fg: R["surface-paper"],
      bg: c.plate,
      use: "text",
      label: `paper on ${id} plate`,
    },
    {
      fg: R["brass-bright"],
      bg: c.plate,
      use: "text",
      label: `brass-bright on ${id} plate`,
    },
    {
      fg: c.figure,
      bg: R["surface-wood"],
      use: "graphic",
      label: `${id} figure on wood`,
    },
    {
      fg: c.figure,
      bg: R["surface-paper"],
      use: "graphic",
      label: `${id} figure on paper`,
    },
    {
      fg: c.figure,
      bg: c.plate,
      use: "graphic",
      label: `${id} figure on ${id} plate`,
    },
    { fg: R.ink, bg: c.figure, use: "display", label: `ink on ${id} figure` },
  ];
}

/** Every allowed text/background pair. Anything else is not allowed. */
export const TEXT_PAIRS: readonly ColorPair[] = [
  { fg: R.ink, bg: R["surface-paper"], use: "record", label: "ink on paper" },
  {
    fg: R["ink-muted"],
    bg: R["surface-paper"],
    use: "text",
    label: "ink-muted on paper",
  },
  {
    fg: R.margin,
    bg: R["surface-paper"],
    use: "text",
    label: "margin on paper",
  },
  { fg: R.seal, bg: R["surface-paper"], use: "text", label: "seal on paper" },
  {
    fg: R["brass-bright"],
    bg: R["surface-wood"],
    use: "text",
    label: "brass-bright on wood",
  },
  {
    fg: R["brass-bright"],
    bg: R["surface-bench"],
    use: "text",
    label: "brass-bright on bench",
  },
  {
    fg: R["surface-paper"],
    bg: R["surface-wood"],
    use: "display",
    label: "paper on wood (titles only)",
  },
  { fg: R.ink, bg: R.brass, use: "text", label: "ink on brass (nameplate)" },
  {
    fg: R.ink,
    bg: R["brass-bright"],
    use: "text",
    label: "ink on brass-bright",
  },
  { fg: R["surface-paper"], bg: R.seal, use: "text", label: "paper on seal" },
  {
    fg: R["surface-paper"],
    bg: R["surface-bench"],
    use: "text",
    label: "paper on bench",
  },
  {
    fg: R["surface-paper"],
    bg: R.ink,
    use: "text",
    label: "paper on ink (selected)",
  },
  {
    fg: R.brass,
    bg: R["surface-wood"],
    use: "graphic",
    label: "brass frame on wood",
  },
  ...(["bolt", "holly", "jinx", "santa"] as const).flatMap(characterPairs),
];

function channel(value: number): number {
  const s = value / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** WCAG 2 relative luminance of a #RRGGBB colour. */
export function relativeLuminance(hex: string): number {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!match) throw new Error(`Not a #RRGGBB colour: ${hex}`);
  const [r, g, b] = match.slice(1).map((part) => channel(parseInt(part, 16)));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

/** WCAG 2 contrast ratio, from 1 to 21. Order of the arguments doesn't matter. */
export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [relativeLuminance(a), relativeLuminance(b)].sort(
    (x, y) => y - x,
  );
  return (light! + 0.05) / (dark! + 0.05);
}

export function isAllowedPair(fg: string, bg: string): boolean {
  const upper = (hex: string) => hex.toUpperCase();
  return TEXT_PAIRS.some(
    (pair) => upper(pair.fg) === upper(fg) && upper(pair.bg) === upper(bg),
  );
}

/** Type scale in px. Tailwind: text-fine, text-label, text-body and so on. */
export const TYPE_SCALE = {
  fine: 14,
  label: 16,
  body: 18,
  record: 20,
  speaker: 28,
  lede: 24,
  count: 40,
  "title-3": 32,
  "title-2": 44,
  gift: 56,
  "title-1": 64,
} as const;

/** Height of one ruled ledger line in px. Record text sits on it. */
export const LINE_HEIGHT_PX = 32;

export const RADII = { paper: "0px", brass: "2px", seal: "9999px" } as const;

export const MOTION = {
  "dur-fast": "150ms",
  "dur-base": "300ms",
  "dur-verdict": "1200ms",
  "ease-gavel": "cubic-bezier(0.55, 0, 0.3, 1.35)",
  "ease-paper": "cubic-bezier(0.22, 1, 0.36, 1)",
} as const;
