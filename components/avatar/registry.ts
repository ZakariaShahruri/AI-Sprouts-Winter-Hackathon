import { BOLT_RIG } from "./characters/bolt/moods";
import { HOLLY_RIG } from "./characters/holly/moods";
import { JINX_RIG } from "./characters/jinx/moods";
import { SANTA_RIG } from "./characters/santa/moods";
import type { CharacterRig } from "./rig";
import type { CharacterId } from "./types";

/**
 * Drawn characters. A character missing here falls back to a labelled
 * placeholder.
 */
const RIGS: Partial<Record<CharacterId, CharacterRig>> = {
  bolt: BOLT_RIG,
  holly: HOLLY_RIG,
  jinx: JINX_RIG,
  santa: SANTA_RIG,
};

export function getRig(character: CharacterId): CharacterRig | undefined {
  return RIGS[character];
}
