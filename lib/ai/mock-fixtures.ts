import { registerMockJson, registerMockStream } from "@/lib/ai/mock";
import { FIXTURE_IDS, FIXTURES, type FixtureId } from "@/lib/fixtures/registry";
import { PRESETS } from "@/lib/presets";
import type { IdeasResponse, Recipient, Verdict } from "@/lib/schemas";

/**
 * Registers the fixtures with mock AI mode, so routes running with AI_MOCK=1
 * answer with the recorded sessions. Routes pass these keys as `mockKey`.
 *
 * - ideas:<id>           JSON, shaped as IdeasResponse ({ gifts })
 * - elf:<id>:<turnIndex> stream text, turnIndex 0 to 5 in debate order
 * - santa:<id>           JSON, the Verdict (crowdNote always present, so it
 *                        also passes SantaModelOutputSchema)
 */

export const mockKeys = {
  ideas: (id: FixtureId) => `ideas:${id}`,
  elf: (id: FixtureId, turnIndex: number) => `elf:${id}:${turnIndex}`,
  santa: (id: FixtureId) => `santa:${id}`,
} as const;

/** Which fixture a recipient gets: its preset if the name matches, else generic. */
export function fixtureIdFor(recipient: Pick<Recipient, "name">): FixtureId {
  const name = recipient.name.trim().toLowerCase();
  const preset = PRESETS.find(
    (candidate) => candidate.recipient.name.toLowerCase() === name,
  );
  return preset?.id ?? "generic";
}

export function registerFixtureMocks(): void {
  for (const id of FIXTURE_IDS) {
    const fixture = FIXTURES[id];
    const ideas: IdeasResponse = { gifts: fixture.ideas };
    const verdict: Verdict = fixture.verdict;

    registerMockJson(mockKeys.ideas(id), ideas);
    fixture.elfStreams.forEach((stream, turnIndex) => {
      registerMockStream(mockKeys.elf(id, turnIndex), stream);
    });
    registerMockJson(mockKeys.santa(id), verdict);
  }
}
