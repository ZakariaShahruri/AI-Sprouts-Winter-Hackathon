import { expect, test } from "@playwright/test";

import { fitsBudget } from "../lib/budget";
import { FIXTURES } from "../lib/fixtures/registry";
import { PRESET_IDS } from "../lib/presets";
import {
  ElfMetaSchema,
  META_DELIMITER,
  SantaResponseSchema,
  isMoodFor,
  type ElfTurnRequest,
  type SantaRequest,
} from "../lib/schemas";

// Runs against the server in mock mode (AI_MOCK=1), so no API credit is used.

const walt = FIXTURES.walt;

/** Each elf turn in the recorded debate, with the transcript before it. */
function waltTurns(): ElfTurnRequest[] {
  const turns: ElfTurnRequest[] = [];
  walt.transcript.forEach((entry, index) => {
    if (entry.kind !== "elf") return;
    turns.push({
      elf: entry.elf,
      round: turns.length < 3 ? 1 : 2,
      recipient: walt.recipient,
      gifts: walt.ideas,
      transcript: walt.transcript.slice(0, index),
    });
  });
  return turns;
}

test("the six Walt turns stream and each ends with a valid META", async ({
  request,
}) => {
  const turns = waltTurns();
  expect(turns).toHaveLength(6);
  const giftIds = walt.ideas.map((gift) => gift.id);

  for (const turn of turns) {
    const response = await request.post("/api/elf", { data: turn });
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe(
      "text/plain; charset=utf-8",
    );

    const text = await response.text();
    const [line, trailer, ...rest] = text.split(META_DELIMITER);
    expect(rest).toHaveLength(0);
    expect(line!.trim().length).toBeGreaterThan(0);

    const meta = ElfMetaSchema.parse(JSON.parse(trailer!));
    expect(isMoodFor(turn.elf, meta.mood)).toBe(true);
    expect(giftIds).toContain(meta.championGiftId);
    if (meta.targets) expect(meta.targets).not.toBe(turn.elf);
  }
});

test("the elf route rejects a bad body", async ({ request }) => {
  const response = await request.post("/api/elf", { data: { elf: "rudolph" } });
  expect(response.status()).toBe(400);
});

for (const id of PRESET_IDS) {
  test(`Santa returns a valid, in-budget verdict for ${id}`, async ({
    request,
  }) => {
    const fixture = FIXTURES[id];
    const body: SantaRequest = {
      recipient: fixture.recipient,
      gifts: fixture.ideas,
      transcript: fixture.transcript,
    };

    const response = await request.post("/api/santa", { data: body });
    expect(response.status()).toBe(200);

    const { verdict } = SantaResponseSchema.parse(await response.json());
    const pick = fixture.ideas.find((gift) => gift.id === verdict.pickGiftId);
    expect(pick).toBeDefined();
    expect(fitsBudget(pick!, fixture.recipient.budget)).toBe(true);
  });
}
