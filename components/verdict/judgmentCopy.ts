/**
 * Courtroom wording for the judgment. Kept here until the Stage 7 copy pass
 * moves it into lib/copy.ts.
 */
export const judgmentCopy = {
  court: "The High Court of the North Pole Workshop",
  inTheMatter: (name: string) => `In the matter of ${name}`,
  asTo: (name: string) => `As to ${name}.`,
  ordered: "It is therefore ordered that the gift be",
  courtNotes: "The court notes:",
  signedBy: "S. Claus",
  signedRole: "Presiding, 24 December",
  sealInitials: "SC",
  byOrder: "By order of Santa",
  particulars: "Particulars of the award",
} as const;

export const ROMAN = ["I", "II", "III"] as const;
