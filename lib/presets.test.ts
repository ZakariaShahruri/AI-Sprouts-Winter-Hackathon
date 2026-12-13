import { describe, expect, it } from "vitest";

import { getPreset, isPresetId, PRESET_IDS, PRESETS } from "@/lib/presets";
import { RecipientSchema } from "@/lib/schemas";

describe("PRESETS", () => {
  it("has one preset per id, in order", () => {
    expect(PRESETS.map((preset) => preset.id)).toEqual([...PRESET_IDS]);
  });

  it.each(PRESETS)("$id has a label and a valid recipient", (preset) => {
    expect(preset.label.length).toBeGreaterThan(0);
    expect(RecipientSchema.parse(preset.recipient)).toEqual(preset.recipient);
  });

  it("matches the planned recipients", () => {
    expect(getPreset("walt").recipient).toMatchObject({
      ageGroup: "senior",
      interests: ["birdwatching", "crosswords", "terrible puns"],
      budget: 40,
    });
    expect(getPreset("maya").recipient).toMatchObject({
      ageGroup: "kid",
      interests: ["dinosaurs", "slime", "space"],
      budget: 25,
    });
    expect(getPreset("theo").recipient).toMatchObject({
      ageGroup: "teen",
      interests: ["guitar", "skateboarding", "mystery novels"],
      budget: 75,
    });
  });
});

describe("getPreset", () => {
  it("throws for an unknown id", () => {
    expect(() => getPreset("nope" as never)).toThrow(/Unknown preset/);
  });
});

describe("isPresetId", () => {
  it("recognises preset ids only", () => {
    expect(isPresetId("maya")).toBe(true);
    expect(isPresetId("generic")).toBe(false);
  });
});
