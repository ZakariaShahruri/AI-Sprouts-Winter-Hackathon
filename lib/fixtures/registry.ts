import type { Fixture } from "@/lib/fixtures/fixture";
import { genericFixture } from "@/lib/fixtures/generic";
import { mayaFixture } from "@/lib/fixtures/maya";
import { theoFixture } from "@/lib/fixtures/theo";
import { waltFixture } from "@/lib/fixtures/walt";
import type { PresetId } from "@/lib/presets";

/** Fixtures for each preset, plus "generic" for everyone else. */
export type FixtureId = PresetId | "generic";

export const FIXTURE_IDS: readonly FixtureId[] = [
  "walt",
  "maya",
  "theo",
  "generic",
];

export const FIXTURES: { readonly [Id in FixtureId]: Fixture } = {
  walt: waltFixture,
  maya: mayaFixture,
  theo: theoFixture,
  generic: genericFixture,
};
