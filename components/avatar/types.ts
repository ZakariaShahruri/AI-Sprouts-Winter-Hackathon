// Local mirror of the character contract. W2a is writing lib/characters.ts and
// lib/schemas.ts in parallel; once merged, swap these for the real imports.

export const CHARACTER_IDS = ["bolt", "holly", "jinx", "santa"] as const;

export type CharacterId = (typeof CHARACTER_IDS)[number];

/** Moods per character, exactly as listed in docs/CHARACTERS.md. */
export const CHARACTER_MOODS = {
  bolt: [
    "neutral",
    "calculating",
    "smug",
    "unimpressed",
    "outraged",
    "defeated",
  ],
  holly: ["neutral", "swooning", "teary", "hurt", "inspired", "triumphant"],
  jinx: ["neutral", "gleeful", "scheming", "offended", "explosive", "sulking"],
  santa: ["pondering", "amused", "delighted", "stern"],
} as const satisfies Record<CharacterId, readonly string[]>;

export type MoodOf<C extends CharacterId> = (typeof CHARACTER_MOODS)[C][number];

export const CHARACTER_NAMES: Record<CharacterId, string> = {
  bolt: "Bolt",
  holly: "Holly",
  jinx: "Jinx",
  santa: "Santa",
};

export type AvatarProps = {
  character: CharacterId;
  mood: string;
  speaking: boolean;
  size?: number;
  className?: string;
};
