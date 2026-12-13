export type CourtSwatch = { name: string; hex: string; use: string };

export const COURT_SWATCHES: readonly CourtSwatch[] = [
  { name: "Walnut panelling", hex: "#3B2416", use: "Walls, page ground" },
  { name: "Bench mahogany", hex: "#5A2E1C", use: "Benches, the dock" },
  { name: "Ledger paper", hex: "#F3ECD9", use: "Transcript, decree" },
  { name: "Clerk's ink", hex: "#1E1A16", use: "All text on paper" },
  { name: "Ledger rule", hex: "#B9CBD9", use: "Ruled lines only" },
  { name: "Margin red", hex: "#B3413A", use: "Margin line, numbers" },
  { name: "Brass", hex: "#B8913A", use: "Nameplates, frames" },
  { name: "Polished brass", hex: "#D9B867", use: "Engraved text on wood" },
  { name: "Bolt, bottle green", hex: "#1F5A3E", use: "Bolt's bench and name" },
  { name: "Holly, claret", hex: "#8E2433", use: "Holly's bench and name" },
  { name: "Jinx, aubergine velvet", hex: "#5A2A7A", use: "Jinx's bench" },
  { name: "Santa, robe red", hex: "#A3172B", use: "The judge, the seal" },
];

export const COURT_ELF_COLOURS = {
  bolt: "#1F5A3E",
  holly: "#8E2433",
  jinx: "#5A2A7A",
} as const;

export const COUNSEL_TITLES = {
  bolt: "Counsel for the Useful",
  holly: "Counsel for the Heartfelt",
  jinx: "Counsel for the Spectacular",
} as const;
