/**
 * Courtroom wording for the petition and the exhibits that lib/copy.ts doesn't
 * have yet. Placeholders awaiting approval: move these into lib/copy.ts in the
 * copy pass and delete this file.
 */
export const petitionCopy = {
  formHead: "Form G-1. To be filed by Christmas Eve.",
  clauses: {
    name: "The petitioner asks the court to find a gift for",
    ageGroup: "who belongs to the age group of",
    interests: "and is known to be fond of",
    budget: "at a cost not to exceed",
    vibe: "and whose spirit may be described as",
  },
  submit: "File the petition",
  presetsHeading: "Precedents on file",
  caseLabel: "Case",
  exhibitLabel: "Exhibit",
  championedBy: "Championed by",
  errors: {
    ageGroupRequired: "Tick an age group so the court knows who to shop for.",
    vibeTooLong: "Keep the vibe to 80 characters.",
  },
} as const;
