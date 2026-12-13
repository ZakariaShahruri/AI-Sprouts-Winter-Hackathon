import type { CharacterRig, TypedMoodConfig } from "../../rig";
import type { MoodOf } from "../../types";
import { BOLT_PARTS } from "./parts";

type BoltMood = MoodOf<"bolt">;

export const BOLT_MOODS = {
  neutral: {
    eyes: "open",
    brows: "level",
    mouth: "neutral",
    arms: "holding",
    prop: "held",
    fx: null,
    anim: "none",
  },
  calculating: {
    eyes: "squint",
    brows: "furrowed",
    mouth: "pursed",
    arms: "chin-tap",
    prop: "raised",
    fx: "numbers",
    head: { tilt: -6 },
    anim: "ponder",
  },
  smug: {
    eyes: "smug",
    brows: "raised-one",
    mouth: "smirk",
    arms: "crossed",
    prop: "tucked",
    fx: "sparkle",
    head: { tilt: 5 },
    anim: "settle",
  },
  unimpressed: {
    eyes: "flat",
    brows: "low",
    mouth: "flat",
    arms: "hip-and-hold",
    prop: "lowered",
    fx: "dots",
    head: { tilt: -3 },
    anim: "settle",
  },
  outraged: {
    eyes: "wide",
    brows: "angry",
    mouth: "shout",
    arms: "raised",
    prop: "waved",
    fx: "steam",
    head: { dy: -1 },
    anim: "shake",
  },
  defeated: {
    eyes: "downcast",
    brows: "sad",
    mouth: "frown",
    arms: "slumped",
    prop: "dropped",
    fx: "sweat",
    head: { dy: 3, tilt: 4 },
    anim: "droop",
  },
} as const satisfies Record<BoltMood, TypedMoodConfig<typeof BOLT_PARTS>>;

export const BOLT_RIG: CharacterRig = {
  id: "bolt",
  name: "Bolt",
  viewBoxSize: 120,
  defaultMood: "neutral" satisfies BoltMood,
  parts: BOLT_PARTS,
  moods: BOLT_MOODS,
};
