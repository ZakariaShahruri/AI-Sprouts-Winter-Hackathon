import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  getNiceList,
  groupByRecipient,
  NICE_LIST_KEY,
  removeFromNiceList,
  saveToNiceList,
  subscribeNiceList,
} from "@/lib/nice-list";
import type { Gift } from "@/lib/schemas";

function gift(id: string): Gift {
  return {
    id,
    name: `Gift ${id}`,
    description: "A fine thing.",
    estimatedPrice: 25,
    category: "useful",
    whyItFits: "It fits.",
  } as Gift;
}

beforeEach(() => localStorage.clear());

describe("nice list", () => {
  it("saves, dedupes and removes", () => {
    saveToNiceList("Walt", gift("a"));
    saveToNiceList("Walt", gift("a"));
    expect(getNiceList()).toHaveLength(1);
    removeFromNiceList(getNiceList()[0]!.id);
    expect(getNiceList()).toHaveLength(0);
  });

  it("drops bad stored data without throwing", () => {
    localStorage.setItem(NICE_LIST_KEY, "{not json");
    expect(getNiceList()).toEqual([]);
    localStorage.setItem(NICE_LIST_KEY, JSON.stringify([{ id: 1 }]));
    expect(getNiceList()).toEqual([]);
  });

  it("returns a stable snapshot and notifies subscribers", () => {
    const listener = vi.fn();
    const off = subscribeNiceList(listener);
    saveToNiceList("Walt", gift("a"));
    expect(listener).toHaveBeenCalledTimes(1);
    expect(getNiceList()).toBe(getNiceList());
    off();
  });

  it("handles 12 people grouped", () => {
    for (let i = 0; i < 12; i++) saveToNiceList(`Person ${i}`, gift("a"));
    saveToNiceList("Person 0", gift("b"));
    const groups = groupByRecipient(getNiceList());
    expect(groups).toHaveLength(12);
    expect(groups[0]!.items).toHaveLength(2);
  });
});
