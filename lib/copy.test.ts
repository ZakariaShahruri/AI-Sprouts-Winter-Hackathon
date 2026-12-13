import { describe, expect, it } from "vitest";

import { copy } from "@/lib/copy";
import { AGE_GROUPS, ELF_IDS, GIFT_CATEGORIES } from "@/lib/schemas";

function leaves(value: unknown, path = "copy"): [string, unknown][] {
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, child]) =>
      leaves(child, `${path}.${key}`),
    );
  }
  return [[path, value]];
}

describe("copy", () => {
  const all = leaves(copy);

  it("has only non-empty strings", () => {
    expect(all.length).toBeGreaterThan(50);
    for (const [path, value] of all) {
      expect(typeof value, path).toBe("string");
      expect((value as string).trim(), path).not.toBe("");
    }
  });

  it("contains no emoji", () => {
    for (const [path, value] of all) {
      expect(value as string, path).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });

  it.each(ELF_IDS)("has a waiting line and an error line for %s", (elf) => {
    expect(copy.waiting[elf]).toBeTruthy();
    expect(copy.errors.elfFailed[elf]).toBeTruthy();
    expect(copy.debate.cheers[elf]).toBeTruthy();
  });

  it("labels every age group and gift category", () => {
    for (const group of AGE_GROUPS) {
      expect(copy.form.ageGroups[group]).toBeTruthy();
    }
    for (const category of GIFT_CATEGORIES) {
      expect(copy.ideas.categories[category]).toBeTruthy();
    }
  });
});
