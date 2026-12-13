import { describe, expect, it } from "vitest";

import { alreadyAudited, auditLine, isExtravagant } from "@/lib/budget-audit";
import { copy } from "@/lib/copy";
import type { Gift } from "@/lib/schemas";

const gift = (estimatedPrice: number) => ({ estimatedPrice }) as Gift;

describe("budget audit", () => {
  it("flags gifts at 90% of the budget or more", () => {
    expect(isExtravagant(gift(45), 50)).toBe(true);
    expect(isExtravagant(gift(50), 50)).toBe(true);
    expect(isExtravagant(gift(44.9), 50)).toBe(false);
    expect(isExtravagant(undefined, 50)).toBe(false);
  });

  it("notices a previous Santa interruption", () => {
    expect(alreadyAudited([])).toBe(false);
    expect(alreadyAudited([{ kind: "santa", text: "Order!" }])).toBe(true);
  });

  it("always returns a line from the fallback list", () => {
    for (const seed of [0, 1, 7, -3]) {
      expect(copy.court.auditLines).toContain(auditLine(seed));
    }
  });
});
