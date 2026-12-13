"use client";

import { useSyncExternalStore } from "react";

import { CHARACTERS } from "@/lib/characters";
import { copy } from "@/lib/copy";
import {
  getRivalryCounts,
  getServerRivalryCounts,
  hasAnyWins,
  subscribeRivalry,
} from "@/lib/rivalry";
import { ELF_IDS } from "@/lib/schemas";

/** "Wins this season: Bolt 3 · Holly 5 · Jinx 1". Hidden while nobody has won. */
export function RivalryLine() {
  const counts = useSyncExternalStore(
    subscribeRivalry,
    getRivalryCounts,
    getServerRivalryCounts,
  );
  if (!hasAnyWins(counts)) return null;
  const board = ELF_IDS.map(
    (elf) => `${CHARACTERS[elf].name} ${counts[elf]}`,
  ).join(" · ");
  return (
    <p data-testid="rivalry-line" className="text-body text-ink-muted">
      {copy.rivalry.label} {board}
    </p>
  );
}
