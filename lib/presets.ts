import type { Recipient } from "@/lib/schemas";

/** One-click sample recipients. All fictional. */

export const PRESET_IDS = ["walt", "maya", "theo"] as const;
export type PresetId = (typeof PRESET_IDS)[number];

export type Preset = {
  id: PresetId;
  label: string;
  recipient: Recipient;
};

export const PRESETS: readonly Preset[] = [
  {
    id: "walt",
    label: "Grandpa Walt",
    recipient: {
      name: "Grandpa Walt",
      ageGroup: "senior",
      interests: ["birdwatching", "crosswords", "terrible puns"],
      budget: 40,
    },
  },
  {
    id: "maya",
    label: "Maya (age 9)",
    recipient: {
      name: "Maya",
      ageGroup: "kid",
      interests: ["dinosaurs", "slime", "space"],
      budget: 25,
      notes: "She is 9.",
    },
  },
  {
    id: "theo",
    label: "Cousin Theo",
    recipient: {
      name: "Cousin Theo",
      ageGroup: "teen",
      interests: ["guitar", "skateboarding", "mystery novels"],
      budget: 75,
    },
  },
];

export function getPreset(id: PresetId): Preset {
  const preset = PRESETS.find((candidate) => candidate.id === id);
  if (!preset) throw new Error(`Unknown preset "${id}"`);
  return preset;
}

export function isPresetId(value: string): value is PresetId {
  return (PRESET_IDS as readonly string[]).includes(value);
}
