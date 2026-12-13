export type PaperSwatch = { name: string; hex: string; use: string };

export const PAPER_SWATCHES: readonly PaperSwatch[] = [
  { name: "Storybook cream", hex: "#F4EAD5", use: "Page stock" },
  { name: "Snow paper", hex: "#FFFBF2", use: "Speech scraps, tags" },
  { name: "Kraft card", hex: "#C9A577", use: "Puppet sticks, backing" },
  { name: "Lamp-black ink", hex: "#2B2118", use: "Body text" },
  { name: "Faded ink", hex: "#5E4C3C", use: "Captions, notes" },
  { name: "Bolt, fir paper", hex: "#2F6B4F", use: "Bolt's cut-outs" },
  { name: "Holly, cranberry paper", hex: "#A8323E", use: "Holly, curtains" },
  { name: "Jinx, plum paper", hex: "#6A3D9A", use: "Jinx's cut-outs" },
  { name: "Santa, postbox red", hex: "#B5262F", use: "Santa, verdict" },
  { name: "Santa, gold foil", hex: "#C99A2E", use: "Stars, seals, bells" },
];

export const PAPER_ELF_COLOURS = {
  bolt: "#2F6B4F",
  holly: "#A8323E",
  jinx: "#6A3D9A",
} as const;
