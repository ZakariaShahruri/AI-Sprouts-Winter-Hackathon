import {
  ELF_IDS,
  RivalryCountsSchema,
  type ElfId,
  type RivalryCounts,
  type TranscriptEntry,
} from "@/lib/schemas";

export const RIVALRY_KEY = "rivalry";

const ZERO: RivalryCounts = Object.freeze({ bolt: 0, holly: 0, jinx: 0 });
const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedCounts: RivalryCounts = ZERO;

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function parseCounts(raw: string | null): RivalryCounts {
  if (!raw) return ZERO;
  try {
    const result = RivalryCountsSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : ZERO;
  } catch {
    return ZERO;
  }
}

/** Stable snapshot for useSyncExternalStore: same object until storage changes. */
export function getRivalryCounts(): RivalryCounts {
  let raw: string | null = null;
  try {
    raw = storage()?.getItem(RIVALRY_KEY) ?? null;
  } catch {
    raw = null;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedCounts = parseCounts(raw);
  }
  return cachedCounts;
}

export function getServerRivalryCounts(): RivalryCounts {
  return ZERO;
}

export function hasAnyWins(counts: RivalryCounts): boolean {
  return ELF_IDS.some((elf) => counts[elf] > 0);
}

/** The elves whose latest championed gift is Santa's pick. */
export function winnersOf(
  transcript: readonly TranscriptEntry[],
  pickGiftId: string,
): ElfId[] {
  const latest = new Map<ElfId, string>();
  for (const entry of transcript) {
    if (entry.kind === "elf") latest.set(entry.elf, entry.championGiftId);
  }
  return ELF_IDS.filter((elf) => latest.get(elf) === pickGiftId);
}

/** Adds one win for each winner. */
export function recordWins(winners: readonly ElfId[]): void {
  if (winners.length === 0) return;
  const next = { ...getRivalryCounts() };
  for (const elf of winners) next[elf] = Math.min(next[elf] + 1, 9999);
  try {
    storage()?.setItem(RIVALRY_KEY, JSON.stringify(next));
  } catch {
    // Storage blocked: the scoreboard just doesn't persist.
  }
  listeners.forEach((listener) => listener());
}

export function subscribeRivalry(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === RIVALRY_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
