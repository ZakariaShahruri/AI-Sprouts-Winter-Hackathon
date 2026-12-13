import { describe, expect, it } from "vitest";

import { waltFixture } from "@/lib/fixtures/walt";
import { SANTA_PERSONA } from "@/lib/prompts/personas/santa";
import { buildSantaPrompt, buildSantaRetryMessage } from "@/lib/prompts/santa";
import type { SantaRequest } from "@/lib/schemas";

const walt: SantaRequest = {
  recipient: waltFixture.recipient,
  gifts: waltFixture.ideas,
  transcript: waltFixture.transcript,
};

describe("Santa persona", () => {
  it("weighs the four things and says ho ho ho once", () => {
    expect(SANTA_PERSONA).toContain("usefulness, meaning, joy and budget");
    expect(SANTA_PERSONA).toContain('"Ho ho ho" once');
    expect(SANTA_PERSONA).toMatch(/jolly, wise and unhurried/);
  });

  it("knows the three elves and has the guardrails", () => {
    for (const name of ["Bolt", "Holly", "Jinx"]) {
      expect(SANTA_PERSONA).toContain(name);
    }
    expect(SANTA_PERSONA).toMatch(/family friendly/i);
    expect(SANTA_PERSONA).toMatch(/no emoji/i);
    expect(SANTA_PERSONA).toMatch(/never mention real brands, real stores/i);
    expect(SANTA_PERSONA.split(/\s+/).length).toBeLessThanOrEqual(250);
  });
});

describe("buildSantaPrompt", () => {
  it("uses the persona as the system prompt", () => {
    expect(buildSantaPrompt(walt).system).toBe(SANTA_PERSONA);
  });

  it("includes the budget and the in-budget rule", () => {
    const { user } = buildSantaPrompt(walt);
    expect(user).toContain("Budget: $40");
    expect(user).toContain("costs $40 or less");
    expect(user).toContain("Never pick a gift over the budget");
  });

  it("includes the cheers and the heckles", () => {
    const { user } = buildSantaPrompt(walt);
    expect(user).toContain("Cheers: Bolt 1, Holly 3, Jinx 5.");
    expect(user).toContain(
      'Heckles: "Will nobody think of the puns? Walt NEEDS more puns!"',
    );
    expect(user).toContain("crowdNote");
  });

  it("says when the crowd was quiet", () => {
    const { user } = buildSantaPrompt({ ...walt, transcript: [] });
    expect(user).toContain("nobody cheered");
    expect(user).toContain("Heckles: none.");
  });

  it("includes the gifts, the debate and a ruling per elf", () => {
    const { user } = buildSantaPrompt(walt);
    for (const gift of walt.gifts) expect(user).toContain(`"${gift.id}"`);
    expect(user).toContain("Save it for the card.");
    expect(user).toContain("rulings: one line for each elf");
    expect(user).toContain("tagPoem: exactly 4");
  });
});

describe("buildSantaRetryMessage", () => {
  it("passes the reason on", () => {
    expect(buildSantaRetryMessage("Too pricey.")).toContain("Too pricey.");
  });
});
