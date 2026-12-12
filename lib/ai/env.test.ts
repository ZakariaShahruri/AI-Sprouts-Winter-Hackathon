import { describe, expect, it } from "vitest";

import {
  assertMockModeAllowed,
  DEFAULT_MODEL,
  isMockMode,
  MockInProductionError,
  resolveModel,
} from "@/lib/ai/env";

describe("resolveModel", () => {
  it("falls back to the default model when nothing is set", () => {
    expect(DEFAULT_MODEL).toBe("claude-sonnet-5-5");
    for (const role of ["ideas", "elf", "santa", "health"] as const) {
      expect(resolveModel(role, {})).toBe(DEFAULT_MODEL);
    }
  });

  it("uses ANTHROPIC_MODEL for every role without an override", () => {
    const env = { ANTHROPIC_MODEL: "model-main" };
    for (const role of ["ideas", "elf", "santa", "health"] as const) {
      expect(resolveModel(role, env)).toBe("model-main");
    }
  });

  it("uses ELF_MODEL only for elves and SANTA_MODEL only for Santa", () => {
    const env = {
      ANTHROPIC_MODEL: "model-main",
      ELF_MODEL: "model-elf",
      SANTA_MODEL: "model-santa",
    };
    expect(resolveModel("elf", env)).toBe("model-elf");
    expect(resolveModel("santa", env)).toBe("model-santa");
    expect(resolveModel("ideas", env)).toBe("model-main");
    expect(resolveModel("health", env)).toBe("model-main");
  });

  it("treats empty or blank values as unset", () => {
    const env = { ANTHROPIC_MODEL: "", ELF_MODEL: "  ", SANTA_MODEL: "" };
    expect(resolveModel("elf", env)).toBe(DEFAULT_MODEL);
    expect(resolveModel("santa", env)).toBe(DEFAULT_MODEL);
  });

  it("reads process.env by default", () => {
    expect(typeof resolveModel("ideas")).toBe("string");
  });
});

describe("isMockMode", () => {
  it("is on only when AI_MOCK is exactly 1", () => {
    expect(isMockMode({ AI_MOCK: "1" })).toBe(true);
    expect(isMockMode({ AI_MOCK: "" })).toBe(false);
    expect(isMockMode({ AI_MOCK: "true" })).toBe(false);
    expect(isMockMode({})).toBe(false);
  });
});

describe("assertMockModeAllowed", () => {
  it("throws when mock mode is on in Vercel production", () => {
    expect(() =>
      assertMockModeAllowed({ AI_MOCK: "1", VERCEL_ENV: "production" }),
    ).toThrow(MockInProductionError);
  });

  it("allows mock mode on previews and locally", () => {
    expect(() =>
      assertMockModeAllowed({ AI_MOCK: "1", VERCEL_ENV: "preview" }),
    ).not.toThrow();
    expect(() => assertMockModeAllowed({ AI_MOCK: "1" })).not.toThrow();
  });

  it("allows production when mock mode is off", () => {
    expect(() =>
      assertMockModeAllowed({ VERCEL_ENV: "production" }),
    ).not.toThrow();
  });
});
