import { describe, expect, it } from "vitest";

import { copy } from "@/lib/copy";
import { PRESETS } from "@/lib/presets";
import { NAME_MAX, RecipientSchema } from "@/lib/schemas";

import { petitionCopy } from "./petitionCopy";
import {
  draftFrom,
  firstInvalidField,
  validateRecipient,
  type RecipientDraft,
} from "./recipientValidation";

const { errors } = copy.form;

const VALID: RecipientDraft = {
  name: "  Aunt Bea ",
  ageGroup: "adult",
  interests: ["jigsaws"],
  budget: 30,
  vibe: "  ",
};

describe("validateRecipient", () => {
  it("returns a trimmed recipient that matches the schema", () => {
    const { recipient, errors: fieldErrors } = validateRecipient(VALID);
    expect(fieldErrors).toEqual({});
    expect(recipient).toEqual({
      name: "Aunt Bea",
      ageGroup: "adult",
      interests: ["jigsaws"],
      budget: 30,
    });
    expect(RecipientSchema.safeParse(recipient).success).toBe(true);
  });

  it("keeps the vibe and carried-over notes", () => {
    const { recipient } = validateRecipient({
      ...VALID,
      vibe: " cozy ",
      notes: "Allergic to glitter.",
    });
    expect(recipient).toMatchObject({
      vibe: "cozy",
      notes: "Allergic to glitter.",
    });
  });

  it("words every missing field", () => {
    const { recipient, errors: fieldErrors } = validateRecipient(draftFrom());
    expect(recipient).toBeUndefined();
    expect(fieldErrors).toEqual({
      name: errors.nameRequired,
      ageGroup: petitionCopy.errors.ageGroupRequired,
      interests: errors.interestsRequired,
      budget: errors.budgetRequired,
    });
  });

  it("words limits that are broken", () => {
    const { errors: fieldErrors } = validateRecipient({
      ...VALID,
      name: "x".repeat(NAME_MAX + 1),
      interests: Array.from({ length: 9 }, (_, i) => `thing ${i}`),
      budget: 0,
      vibe: "v".repeat(81),
    });
    expect(fieldErrors).toEqual({
      name: errors.nameTooLong,
      interests: errors.interestsTooMany,
      budget: errors.budgetRange,
      vibe: petitionCopy.errors.vibeTooLong,
    });
  });

  it("flags a single interest that is too long", () => {
    const { errors: fieldErrors } = validateRecipient({
      ...VALID,
      interests: ["x".repeat(41)],
    });
    expect(fieldErrors.interests).toBe(errors.interestTooLong);
  });
});

describe("draftFrom", () => {
  it.each(PRESETS)("round-trips the $id preset", (preset) => {
    expect(validateRecipient(draftFrom(preset.recipient)).recipient).toEqual(
      preset.recipient,
    );
  });
});

describe("firstInvalidField", () => {
  it("follows petition order", () => {
    expect(firstInvalidField({ budget: "x", interests: "y", vibe: "z" })).toBe(
      "interests",
    );
    expect(firstInvalidField({})).toBeUndefined();
  });
});
