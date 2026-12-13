import { describe, expect, it } from "vitest";

import { BUDGET_MAX, BUDGET_MIN } from "@/lib/schemas";

import { parseBudget } from "./budgetValue";

describe("parseBudget", () => {
  it.each([
    ["40", 40],
    ["$1,250", 1250],
    ["12.99", 12],
    [" 75 ", 75],
  ])("reads %j as %d whole dollars", (text, expected) => {
    expect(parseBudget(text)).toBe(expected);
  });

  it("is undefined with no digits", () => {
    expect(parseBudget("")).toBeUndefined();
    expect(parseBudget("abc")).toBeUndefined();
  });

  it("clamps to the schema limits", () => {
    expect(parseBudget("0")).toBe(BUDGET_MIN);
    expect(parseBudget("999999")).toBe(BUDGET_MAX);
    expect(parseBudget("9".repeat(400))).toBe(BUDGET_MAX);
  });
});
