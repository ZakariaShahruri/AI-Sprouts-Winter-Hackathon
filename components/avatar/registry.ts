import { BOLT_RIG } from "./characters/bolt/moods";
import { SANTA_RIG } from "./characters/santa/moods";
import type { CharacterRig } from "./rig";
import type { CharacterId } from "./types";

/**
 * Drawn characters. Stage 4 adds Holly, Jinx and Santa here; until then the
 * renderer shows a labelled placeholder for them.
 */
const RIGS: Partial<Record<CharacterId, CharacterRig>> = {
  bolt: BOLT_RIG,
  santa: SANTA_RIG,
};

export function getRig(character: CharacterId): CharacterRig | undefined {
  return RIGS[character];
}
