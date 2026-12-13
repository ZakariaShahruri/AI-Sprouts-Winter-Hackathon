import type { CharacterRig, TypedMoodConfig } from "../../rig";
import type { MoodOf } from "../../types";
import { JINX_PARTS } from "./parts";

type JinxMood = MoodOf<"jinx">;

export const JINX_MOODS = {
  neutral: {
    eyes: "mismatched",
    brows: "wild",
    mouth: "crooked",
    arms: "hip-and-hold",
    prop: "cracker-side",
    fx: null,
    head: { tilt: -3 },
    anim: "none",
  },
  gleeful: {
    eyes: "glee",
    brows: "up-high",
    mouth: "laugh",
    arms: "both-up",
    prop: "box-popped",
    fx: "dings",
    head: { dy: -2, tilt: -6 },
    anim: "bounce",
  },
  scheming: {
    eyes: "shifty",
    brows: "sly",
    mouth: "smirk",
    arms: "steeple",
    prop: "box-waiting",
    fx: "glint",
    head: { tilt: 7 },
    anim: "ponder",
  },
  offended: {
    eyes: "glare",
    brows: "cross",
    mouth: "pout",
    arms: "crossed",
    prop: "cracker-tucked",
    fx: "anger",
    head: { dy: -1, tilt: -8 },
    anim: "settle",
  },
  explosive: {
    eyes: "wild",
    brows: "flared",
    mouth: "shout",
    arms: "flail",
    prop: "cracker-lit",
    fx: "burst",
    head: { dy: -2 },
    anim: "shake",
  },
  sulking: {
    eyes: "droopy",
    brows: "sag",
    mouth: "sulk",
    arms: "dangle",
    prop: "box-flopped",
    fx: "raincloud",
    head: { dy: 3, tilt: -6 },
    anim: "droop",
  },
} as const satisfies Record<JinxMood, TypedMoodConfig<typeof JINX_PARTS>>;

export const JINX_RIG: CharacterRig = {
  id: "jinx",
  name: "Jinx",
  viewBoxSize: 120,
  defaultMood: "neutral" satisfies JinxMood,
  parts: JINX_PARTS,
  moods: JINX_MOODS,
};
