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
    const finished = new Set([
      "budgetAudit",
      "familyMode",
      "interview",
      "liveGallery",
      "rivalry",
      "shareLink",
      "sketch",
    ]);
    for (const [name, value] of Object.entries(flags)) {
      expect(value).toBe(finished.has(name));
    }
  });

  it("can't be changed at runtime", () => {
    expect(Object.isFrozen(flags)).toBe(true);
  });
});
