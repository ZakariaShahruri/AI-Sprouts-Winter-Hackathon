import type { z } from "zod";

import { copy } from "@/lib/copy";
import { RecipientSchema, type AgeGroup, type Recipient } from "@/lib/schemas";

import { petitionCopy } from "./petitionCopy";

/** The form fields, in the order they appear on the petition. */
export const RECIPIENT_FIELDS = [
  "name",
  "ageGroup",
  "interests",
  "budget",
  "vibe",
] as const;
export type RecipientField = (typeof RECIPIENT_FIELDS)[number];

/** What the form holds while it's being filled in. */
export type RecipientDraft = {
  name: string;
  ageGroup?: AgeGroup;
  interests: string[];
  budget?: number;
  vibe: string;
  /** Not editable here; carried through from a preset. */
  notes?: string;
};

export type FieldErrors = Partial<Record<RecipientField, string>>;

export type ValidationResult =
  | { recipient: Recipient; errors: FieldErrors }
  | { recipient?: undefined; errors: FieldErrors };

export function draftFrom(recipient?: Recipient): RecipientDraft {
  return {
    name: recipient?.name ?? "",
    ageGroup: recipient?.ageGroup,
    interests: [...(recipient?.interests ?? [])],
    budget: recipient?.budget,
    vibe: recipient?.vibe ?? "",
    ...(recipient?.notes ? { notes: recipient.notes } : {}),
  };
}

const { errors } = copy.form;

function messageFor(field: RecipientField, issue: z.core.$ZodIssue): string {
  switch (field) {
    case "name":
      return issue.code === "too_big"
        ? errors.nameTooLong
        : errors.nameRequired;
    case "ageGroup":
      return petitionCopy.errors.ageGroupRequired;
    case "interests":
      if (issue.path.length > 1) return errors.interestTooLong;
      return issue.code === "too_big"
        ? errors.interestsTooMany
        : errors.interestsRequired;
    case "budget":
      return issue.code === "invalid_type"
        ? errors.budgetRequired
        : errors.budgetRange;
    case "vibe":
      return petitionCopy.errors.vibeTooLong;
  }
}

function isField(value: unknown): value is RecipientField {
  return (RECIPIENT_FIELDS as readonly unknown[]).includes(value);
}

/** Checks the draft against RecipientSchema and words any errors per field. */
export function validateRecipient(draft: RecipientDraft): ValidationResult {
  const vibe = draft.vibe.trim();
  const candidate = {
    name: draft.name,
    ageGroup: draft.ageGroup,
    interests: draft.interests,
    budget: draft.budget,
    ...(vibe ? { vibe } : {}),
    ...(draft.notes ? { notes: draft.notes } : {}),
  };
  const result = RecipientSchema.safeParse(candidate);
  if (result.success) return { recipient: result.data, errors: {} };

  const fieldErrors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (isField(field) && !fieldErrors[field]) {
      fieldErrors[field] = messageFor(field, issue);
    }
  }
  return { errors: fieldErrors };
}

/** The first field with an error, in petition order. */
export function firstInvalidField(
  fieldErrors: FieldErrors,
): RecipientField | undefined {
  return RECIPIENT_FIELDS.find((field) => fieldErrors[field]);
}
