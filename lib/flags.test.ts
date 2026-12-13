import { describe, expect, it } from "vitest";

import { flags } from "@/lib/flags";

describe("flags", () => {
  it("has every expected flag", () => {
    expect(Object.keys(flags).sort()).toEqual(
      [
        "appeal",
        "budgetAudit",
        "familyMode",
        "interview",
        "liveGallery",
        "rivalry",
        "shareLink",
        "sketch",
        "sound",
      ].sort(),
    );
  });

  it("turns everything off except finished features", () => {
    const on = Object.entries(flags)
      .filter(([, value]) => value)
      .map(([name]) => name)
      .sort();
    expect(on).toEqual(["budgetAudit", "rivalry"]);
  });

  it("can't be changed at runtime", () => {
    expect(Object.isFrozen(flags)).toBe(true);
  });
});
