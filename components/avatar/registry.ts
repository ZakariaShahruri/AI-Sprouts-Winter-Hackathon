import { BOLT_RIG } from "./characters/bolt/moods";
import { HOLLY_RIG } from "./characters/holly/moods";
import { JINX_RIG } from "./characters/jinx/moods";
import type { CharacterRig } from "./rig";
import type { CharacterId } from "./types";

/**
 * Drawn characters. Stage 4 adds Holly, Jinx and Santa here; until then the
 * renderer shows a labelled placeholder for them.
 */
const RIGS: Partial<Record<CharacterId, CharacterRig>> = {
  bolt: BOLT_RIG,
  holly: HOLLY_RIG,
  jinx: JINX_RIG,
};

export function getRig(character: CharacterId): CharacterRig | undefined {
  return RIGS[character];
}
