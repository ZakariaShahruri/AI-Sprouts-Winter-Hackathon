import type { ElfId } from "@/lib/schemas";

/**
 * Courtroom wording for the hearing. Kept here until the Stage 7 copy pass
 * moves it into lib/copy.ts.
 */
export const courtCopy = {
  presiding: "The Hon. S. Claus, presiding",
  inRe: "In re",
  budget: "budget",
  recordLabel: "Official record",
  recordHead: "Official record of the hearing",
  fromGallery: "[From the gallery]",
  addressCourt: "Address the court",
  enterRecord: "Enter into the record",
  applaudGroup: "Applaud counsel",
  applaud: (name: string) => `Applaud ${name}`,
  cheers: "Cheers",
  carryOn: "Carry on",
  counsel: {
    bolt: "Counsel for the Useful",
    holly: "Counsel for the Heartfelt",
    jinx: "Counsel for the Spectacular",
  } satisfies Record<ElfId, string>,
} as const;
