export type ToyPaint = { name: string; hex: string; use: string };

export const TOY_PAINTS: readonly ToyPaint[] = [
  { name: "Butter backdrop", hex: "#FFF1D6", use: "Page, sky" },
  { name: "Sage wall", hex: "#CFE3C8", use: "Diorama back wall" },
  { name: "Pine shelf", hex: "#D9A066", use: "Wood, floors, bases" },
  { name: "Walnut stain", hex: "#8A5A32", use: "Wood edges, shadows" },
  { name: "Toy ink", hex: "#2B211B", use: "All text, outlines" },
  { name: "Cotton white", hex: "#FFFFFF", use: "Plaques, faces" },
  { name: "Bolt, tin green", hex: "#1F7A4C", use: "Bolt" },
  { name: "Holly, lacquer red", hex: "#C23A47", use: "Holly" },
  { name: "Jinx, painted violet", hex: "#7046E0", use: "Jinx, solid only" },
  { name: "Santa, sleigh red", hex: "#D7263D", use: "Santa" },
  { name: "Santa, star gold", hex: "#F2B33D", use: "Bells, buttons, stars" },
];

export const TOY_ELF_COLOURS = {
  bolt: "#1F7A4C",
  holly: "#C23A47",
  jinx: "#7046E0",
} as const;

/** Darker edge of each paint, used for the chunky bottom shadow. */
export const TOY_ELF_EDGES = {
  bolt: "#145536",
  holly: "#8E2632",
  jinx: "#4E2EAB",
} as const;
