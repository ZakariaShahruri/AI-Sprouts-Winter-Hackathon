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

  it("turns unfinished flags off", () => {
    const finished = ["shareLink"];
    for (const [name, value] of Object.entries(flags)) {
      if (!finished.includes(name)) expect(value).toBe(false);
    }
  });

  it("can't be changed at runtime", () => {
    expect(Object.isFrozen(flags)).toBe(true);
  });
});
