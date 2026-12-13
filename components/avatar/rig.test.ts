import { describe, expect, it } from "vitest";

import {
  avatarLabel,
  findMissingVariants,
  headPoseTransform,
  resolveMood,
  type CharacterRig,
  type MoodConfig,
} from "./rig";

const NEUTRAL: MoodConfig = {
  eyes: "open",
  brows: "level",
  mouth: "line",
  arms: "down",
  prop: "held",
  fx: null,
  anim: "none",
};

function makeRig(overrides: Partial<CharacterRig> = {}): CharacterRig {
  return {
    id: "bolt",
    name: "Test",
    viewBoxSize: 120,
    defaultMood: "neutral",
    parts: {
      body: null,
      head: null,
      eyes: { open: null },
      brows: { level: null },
      mouth: { line: null },
      arms: { down: null },
      prop: { held: null },
      fx: { sparkle: null },
    },
    moods: { neutral: NEUTRAL, happy: { ...NEUTRAL, fx: "sparkle" } },
    ...overrides,
  };
}

describe("resolveMood", () => {
  it("keeps a mood the rig knows", () => {
    expect(resolveMood(makeRig(), "happy")).toBe("happy");
  });

  it("falls back to the default mood for an unknown mood", () => {
    expect(resolveMood(makeRig(), "furious")).toBe("neutral");
    expect(resolveMood(makeRig(), "")).toBe("neutral");
  });

  it("ignores inherited object keys", () => {
    expect(resolveMood(makeRig(), "toString")).toBe("neutral");
    expect(resolveMood(makeRig(), "__proto__")).toBe("neutral");
  });

  it("uses the rig's own default when it has no neutral", () => {
    const rig = makeRig({
      defaultMood: "pondering",
      moods: { pondering: NEUTRAL },
    });
    expect(resolveMood(rig, "neutral")).toBe("pondering");
  });
});

describe("avatarLabel", () => {
  it("names the character and the mood", () => {
    expect(avatarLabel("Bolt", "smug")).toBe("Bolt, smug");
  });
});

describe("headPoseTransform", () => {
  it("defaults to no offset and no tilt", () => {
    expect(headPoseTransform(undefined)).toBe(
      "translate(0px, 0px) rotate(0deg)",
    );
  });

  it("applies tilt and drop", () => {
    expect(headPoseTransform({ tilt: -6, dy: 3 })).toBe(
      "translate(0px, 3px) rotate(-6deg)",
    );
  });
});

describe("findMissingVariants", () => {
  it("is empty when every mood points at a real variant", () => {
    expect(findMissingVariants(makeRig())).toEqual([]);
  });

  it("lists mood configs that point at missing drawings", () => {
    const rig = makeRig({
      moods: { neutral: { ...NEUTRAL, mouth: "grin", fx: "steam" } },
    });
    expect(findMissingVariants(rig)).toEqual([
      "neutral.mouth=grin",
      "neutral.fx=steam",
    ]);
  });
});
