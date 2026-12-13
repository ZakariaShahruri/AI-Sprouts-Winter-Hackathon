import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  mockCompleteJsonText,
  mockStreamText,
  resetMock,
  setMockOptions,
} from "@/lib/ai/mock";
import {
  fixtureIdFor,
  mockKeys,
  registerFixtureMocks,
} from "@/lib/ai/mock-fixtures";
import { FIXTURE_IDS, FIXTURES } from "@/lib/fixtures/registry";
import {
  IdeasResponseSchema,
  SantaModelOutputSchema,
  VerdictSchema,
} from "@/lib/schemas";

async function collect(iterable: AsyncIterable<string>): Promise<string> {
  let text = "";
  for await (const chunk of iterable) text += chunk;
  return text;
}

beforeEach(() => {
  resetMock();
  setMockOptions({ chunkDelayMs: 0, chunkSize: 64 });
  registerFixtureMocks();
});

afterEach(() => {
  resetMock();
});

describe("mockKeys", () => {
  it("builds the agreed key formats", () => {
    expect(mockKeys.ideas("walt")).toBe("ideas:walt");
    expect(mockKeys.ideas("generic")).toBe("ideas:generic");
    expect(mockKeys.elf("maya", 3)).toBe("elf:maya:3");
    expect(mockKeys.santa("theo")).toBe("santa:theo");
  });
});

describe.each(FIXTURE_IDS)("registered mocks for %s", (id) => {
  const fixture = FIXTURES[id];

  it("answers the ideas key with a valid ideas response", async () => {
    const text = await mockCompleteJsonText(mockKeys.ideas(id));
    const parsed = IdeasResponseSchema.parse(JSON.parse(text));
    expect(parsed.gifts).toEqual(fixture.ideas);
  });

  it("streams every elf turn", async () => {
    for (const [turnIndex, stream] of fixture.elfStreams.entries()) {
      const text = await collect(mockStreamText(mockKeys.elf(id, turnIndex)));
      expect(text).toBe(stream);
    }
  });

  it("answers the santa key with a verdict in both shapes", async () => {
    const data: unknown = JSON.parse(
      await mockCompleteJsonText(mockKeys.santa(id)),
    );
    expect(VerdictSchema.parse(data)).toEqual(fixture.verdict);
    expect(SantaModelOutputSchema.safeParse(data).success).toBe(true);
  });
});

describe("fixtureIdFor", () => {
  it("matches preset names, ignoring case and spaces", () => {
    expect(fixtureIdFor({ name: "Grandpa Walt" })).toBe("walt");
    expect(fixtureIdFor({ name: "  maya " })).toBe("maya");
    expect(fixtureIdFor({ name: "COUSIN THEO" })).toBe("theo");
  });

  it("falls back to generic for anyone else", () => {
    expect(fixtureIdFor({ name: "Uncle Bartholomew" })).toBe("generic");
  });
});
