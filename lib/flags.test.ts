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
        "shareLink",
        "sketch",
        "sound",
      ].sort(),
    );
  });

  it("turns everything off by default", () => {
    for (const [name, value] of Object.entries(flags)) {
      if (name !== "sketch") expect(value).toBe(false);
    }
  });

  it("can't be changed at runtime", () => {
    expect(Object.isFrozen(flags)).toBe(true);
  });
});
