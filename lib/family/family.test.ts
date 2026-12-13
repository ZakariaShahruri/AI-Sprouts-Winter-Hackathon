import { describe, expect, it } from "vitest";

import {
  buildFamilyRequest,
  canPlanFamily,
  suggestBudget,
} from "@/lib/family/request";
import { evenSplit, isValidAllocation } from "@/lib/family/resolve";
import type { SavedGift } from "@/lib/schemas";

function saved(recipientName: string, id: string, price: number): SavedGift {
  return {
    id: `${recipientName}::${id}`,
    recipientName,
    savedAt: "2026-12-01T00:00:00.000Z",
    gift: {
      id,
      name: `Gift ${id}`,
      description: "d",
      estimatedPrice: price,
      category: "wild",
      whyItFits: "w",
    },
  } as SavedGift;
}

const items = [
  saved("Ann", "a1", 20),
  saved("Ann", "a2", 60),
  saved("Bo", "b1", 30),
];
const request = buildFamilyRequest(items, 100);
const reason = () => "ok";

describe("family request", () => {
  it("needs two people", () => {
    expect(canPlanFamily(items)).toBe(true);
    expect(canPlanFamily(items.slice(0, 2))).toBe(false);
  });
  it("groups gifts by person", () => {
    expect(request.people.map((p) => p.name)).toEqual(["Ann", "Bo"]);
    expect(request.people[0]?.gifts).toHaveLength(2);
  });
  it("suggests an average-based budget", () => {
    expect(suggestBudget(items)).toBe(70);
  });
});

describe("family allocation", () => {
  const first = {
    recipientName: "Ann",
    giftId: "a1",
    allocation: 50,
    reason: "r",
  };
  const second = {
    recipientName: "Bo",
    giftId: "b1",
    allocation: 50,
    reason: "r",
  };
  const good = [first, second];
  it("accepts a valid split", () => {
    expect(isValidAllocation(request, good)).toBe(true);
  });
  it("rejects going over the total", () => {
    const over = good.map((g) => ({ ...g, allocation: 60 }));
    expect(isValidAllocation(request, over)).toBe(false);
  });
  it("rejects unknown gifts, missing people and short allocations", () => {
    expect(
      isValidAllocation(request, [{ ...first, giftId: "zz" }, second]),
    ).toBe(false);
    expect(isValidAllocation(request, [first])).toBe(false);
    expect(
      isValidAllocation(request, [{ ...first, allocation: 5 }, second]),
    ).toBe(false);
  });
  it("splits evenly as a fallback and stays in budget", () => {
    const split = evenSplit(request, reason);
    expect(split.map((s) => s.giftId)).toEqual(["a1", "b1"]);
    expect(split.reduce((s, a) => s + a.allocation, 0)).toBeLessThanOrEqual(
      100,
    );
    expect(isValidAllocation(request, split)).toBe(true);
  });
  it("picks the cheapest gift when nothing fits the share", () => {
    const tight = buildFamilyRequest(items, 10);
    expect(evenSplit(tight, reason)[0]?.giftId).toBe("a1");
  });
});
