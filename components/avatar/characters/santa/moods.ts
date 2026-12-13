import type { CharacterRig, TypedMoodConfig } from "../../rig";
import type { MoodOf } from "../../types";
import { SANTA_PARTS } from "./parts";

type SantaMood = MoodOf<"santa">;

// The gavel rests while he ponders or chuckles, goes up when he's delighted
// and is held ready when he's stern. Pondering keeps the head still so the
// beard-stroking hand (an fx) stays on the beard.
export const SANTA_MOODS = {
  pondering: {
    eyes: "up",
    brows: "lifted",
    mouth: "hmm",
    arms: "lap-and-beard",
    prop: "resting",
    fx: "beard-hand",
    anim: "ponder",
  },
  amused: {
    eyes: "merry",
    brows: "soft",
    mouth: "chuckle",
    arms: "belly",
    prop: "resting",
    fx: "chuckle",
    head: { tilt: 4 },
    anim: "bounce",
  },
  delighted: {
    eyes: "closed-joy",
    brows: "arched",
    mouth: "laugh",
    arms: "gavel-up",
    prop: "raised",
    fx: "sparkle",
    head: { tilt: -3, dy: -2 },
    anim: "bounce",
  },
  stern: {
    eyes: "steady",
    brows: "knit",
    mouth: "firm",
    arms: "gavel-ready",
    prop: "ready",
    fx: null,
    head: { dy: 1 },
    anim: "settle",
  },
} as const satisfies Record<SantaMood, TypedMoodConfig<typeof SANTA_PARTS>>;

export const SANTA_RIG: CharacterRig = {
  id: "santa",
  name: "Santa",
  viewBoxSize: 120,
  defaultMood: "pondering" satisfies SantaMood,
  parts: SANTA_PARTS,
  moods: SANTA_MOODS,
};
