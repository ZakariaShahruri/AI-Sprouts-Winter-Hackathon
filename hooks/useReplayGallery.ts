import { useEffect, useRef } from "react";
import { ELF_IDS, type CheersTally, type ElfId } from "@/lib/schemas";
import { fixtureFor } from "@/lib/data-source/fixture";
import type { WorkshopState } from "@/lib/workshop-machine";

/** The cheers the recorded debate's gallery gave before round two. */
export function recordedCheers(state: WorkshopState): CheersTally | undefined {
  if (!state.recipient) return undefined;
  const entry = fixtureFor(state.recipient).transcript.find(
    (item) => item.kind === "cheers",
  );
  return entry?.kind === "cheers" ? entry.tally : undefined;
}

/** How many cheers each elf still needs to reach the recorded count. */
export function missingCheers(
  recorded: CheersTally,
  current: CheersTally,
): ElfId[] {
  return ELF_IDS.flatMap((elf) =>
    Array.from(
      { length: Math.max(0, recorded[elf] - current[elf]) },
      () => elf,
    ),
  );
}

/**
 * In a replay the recorded elves talk about the cheers their gallery gave.
 * While the last opening turn plays, top the bench counts up to that
 * recording so round two's lines match what the audience sees.
 */
export function useReplayGallery(
  replay: boolean,
  state: WorkshopState,
  cheer: (elf: ElfId) => void,
) {
  const seeded = useRef(false);
  const lastOpening =
    state.phase === "debating" &&
    state.turnIndex === 2 &&
    state.turn?.status === "streaming";

  useEffect(() => {
    if (state.phase !== "debating") seeded.current = false;
    if (!replay || !lastOpening || seeded.current) return;
    seeded.current = true;
    const recorded = recordedCheers(state);
    if (!recorded) return;
    for (const elf of missingCheers(recorded, state.tally)) cheer(elf);
  }, [replay, lastOpening, state, cheer]);
}
