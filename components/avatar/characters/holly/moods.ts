import type { CharacterRig, TypedMoodConfig } from "../../rig";
import type { MoodOf } from "../../types";
import { HOLLY_PARTS } from "./parts";

type HollyMood = MoodOf<"holly">;

export const HOLLY_MOODS = {
  neutral: {
    eyes: "soft",
    brows: "soft",
    mouth: "smile",
    arms: "holding",
    prop: "album-held",
    fx: null,
    anim: "none",
  },
  swooning: {
    eyes: "hearts",
    brows: "lifted",
    mouth: "sigh",
    arms: "hug",
    prop: "album-hugged",
    fx: "hearts",
    head: { tilt: 8 },
    anim: "settle",
  },
  teary: {
    eyes: "welling",
    brows: "worried",
    mouth: "wobble",
    arms: "open-hold",
    prop: "album-open",
    fx: "tear",
    head: { dy: 2, tilt: -4 },
    anim: "droop",
  },
  hurt: {
    eyes: "wounded",
    brows: "pinched",
    mouth: "quiver",
    arms: "cup-clutch",
    prop: "cup-clutched",
    fx: "broken-heart",
    head: { tilt: -6 },
    anim: "shake",
  },
  inspired: {
    eyes: "starry",
    brows: "high",
    mouth: "gasp",
    arms: "point-up",
    prop: "cup-side",
    fx: "sparkle",
    head: { dy: -2, tilt: 4 },
    anim: "bounce",
  },
  triumphant: {
    eyes: "beaming",
    brows: "proud",
    mouth: "grin",
    arms: "raised",
    prop: "album-aloft",
    fx: "confetti",
    head: { dy: -1, tilt: -3 },
    anim: "bounce",
  },
} as const satisfies Record<HollyMood, TypedMoodConfig<typeof HOLLY_PARTS>>;

export const HOLLY_RIG: CharacterRig = {
  id: "holly",
  name: "Holly",
  viewBoxSize: 120,
  defaultMood: "neutral" satisfies HollyMood,
  parts: HOLLY_PARTS,
  moods: HOLLY_MOODS,
};
