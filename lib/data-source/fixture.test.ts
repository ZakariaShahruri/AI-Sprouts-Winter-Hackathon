import { describe, expect, it } from "vitest";

import { fixtureIdFor } from "@/lib/ai/mock-fixtures";
import { FIXTURES } from "@/lib/fixtures/registry";
import { PRESETS, getPreset } from "@/lib/presets";
import { META_DELIMITER, type ElfTurnRequest } from "@/lib/schemas";

import {
  createFixtureSource,
  fixtureIdForName,
  fixtureStreamFor,
} from "./fixture";
import { DataSourceError } from "./types";

const walt = getPreset("walt").recipient;
const gifts = FIXTURES.walt.ideas;

function turnRequest(
  elf: ElfTurnRequest["elf"],
  round: ElfTurnRequest["round"],
): ElfTurnRequest {
  return { elf, round, recipient: walt, gifts, transcript: [] };
}

async function collect(iterable: AsyncIterable<string>): Promise<string[]> {
  const chunks: string[] = [];
  for await (const chunk of iterable) chunks.push(chunk);
  return chunks;
}

describe("fixtureIdForName", () => {
  it("matches fixtureIdFor for presets, odd casing and strangers", () => {
    const names = [
      ...PRESETS.map((preset) => preset.recipient.name),
      "  grandpa WALT ",
      "maya",
      "Someone Else",
    ];
    for (const name of names) {
      expect(fixtureIdForName(name)).toBe(fixtureIdFor({ name }));
    }
  });
});

describe("fixtureStreamFor", () => {
  it("finds each elf's turn by round, whatever the recorded order", () => {
    const stream = fixtureStreamFor(FIXTURES.walt, { elf: "holly", round: 2 });
    expect(stream).toContain("you sweet little chaos goblin");
    expect(stream).toContain(META_DELIMITER);
  });
});

describe("createFixtureSource", () => {
  it("returns the recipient's ideas and verdict", async () => {
    const source = createFixtureSource();
    expect(source.kind).toBe("fixture");
    await expect(source.getIdeas({ recipient: walt })).resolves.toEqual({
      gifts,
    });
    await expect(
      source.getVerdict({ recipient: walt, gifts, transcript: [] }),
    ).resolves.toEqual({ verdict: FIXTURES.walt.verdict });
  });

  it("uses the generic fixture for unknown names", async () => {
    const source = createFixtureSource();
    const { gifts: generic } = await source.getIdeas({
      recipient: { ...walt, name: "Aunt Nobody" },
    });
    expect(generic).toEqual(FIXTURES.generic.ideas);
  });

  it("leaves out excluded gifts while at least four are left", async () => {
    const source = createFixtureSource();
    const exclude = [gifts[0]!.name, gifts[1]!.name.toUpperCase()];
    const { gifts: some } = await source.getIdeas({ recipient: walt, exclude });
    expect(some).toEqual(gifts.slice(2));

    const all = gifts.map((gift) => gift.name);
    const { gifts: every } = await source.getIdeas({
      recipient: walt,
      exclude: all,
    });
    expect(every).toEqual(gifts);
  });

  it("streams a turn in chunks of the given size", async () => {
    const source = createFixtureSource({ chunkSize: 5 });
    const chunks = await collect(source.streamElfTurn(turnRequest("bolt", 1)));
    expect(chunks.join("")).toBe(FIXTURES.walt.elfStreams[0]);
    expect(chunks.slice(0, -1).every((chunk) => chunk.length === 5)).toBe(true);
  });

  it("stops streaming when aborted", async () => {
    const source = createFixtureSource({ chunkSize: 1, chunkDelayMs: 1 });
    const controller = new AbortController();
    const chunks: string[] = [];
    const run = (async () => {
      for await (const chunk of source.streamElfTurn(
        turnRequest("jinx", 1),
        controller.signal,
      )) {
        chunks.push(chunk);
        if (chunks.length === 3) controller.abort();
      }
    })();
    await expect(run).rejects.toBeInstanceOf(DataSourceError);
    expect(chunks).toHaveLength(3);
  });

  it("rejects ideas and verdicts once aborted", async () => {
    const source = createFixtureSource({ responseDelayMs: 50 });
    const controller = new AbortController();
    const ideas = source.getIdeas({ recipient: walt }, controller.signal);
    controller.abort();
    await expect(ideas).rejects.toMatchObject({ kind: "aborted" });
    await expect(
      source.getVerdict(
        { recipient: walt, gifts, transcript: [] },
        controller.signal,
      ),
    ).rejects.toMatchObject({ kind: "aborted" });
  });
});
