import { resetTurnSkip } from "@/components/debate/readingWait";
import type { TranscriptEntry } from "@/lib/schemas";
import { cancelSpeech, isReadAloudOn, speak } from "@/lib/voices";

/**
 * "Back": a cursor over the finished elf turns in the record. While it is
 * set the debate is in review mode: the reviewed turn is highlighted and has
 * the floor, and no new turn starts until the cursor steps forward past the
 * newest finished turn.
 */

/** Transcript index of the reviewed elf turn, or null when live. */
let cursor: number | null = null;
const listeners = new Set<() => void>();
const liveWaiters = new Set<() => void>();

function setCursor(next: number | null) {
  if (cursor === next) return;
  cursor = next;
  for (const listener of listeners) listener();
  if (next === null) {
    const waiting = [...liveWaiters];
    liveWaiters.clear();
    for (const resume of waiting) resume();
  }
}

/** The reviewed transcript index, or null when the debate is live. */
export function getReviewIndex(): number | null {
  return cursor;
}

export function isReviewing(): boolean {
  return cursor !== null;
}

/** For useSyncExternalStore. */
export function subscribeReview(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function elfIndexes(transcript: readonly TranscriptEntry[]): number[] {
  const indexes: number[] = [];
  transcript.forEach((entry, index) => {
    if (entry.kind === "elf") indexes.push(index);
  });
  return indexes;
}

/**
 * The turn on the stage right now: the reviewed one, else the live one. A
 * turn still streaming sits after the whole record.
 */
function shownIndex(
  transcript: readonly TranscriptEntry[],
  streaming: boolean,
): number {
  if (cursor !== null) return cursor;
  if (streaming) return transcript.length;
  return transcript.findLastIndex((entry) => entry.kind === "elf");
}

function previousTurn(
  transcript: readonly TranscriptEntry[],
  streaming: boolean,
): number | undefined {
  const shown = shownIndex(transcript, streaming);
  return elfIndexes(transcript).findLast((index) => index < shown);
}

/** True when there is a finished turn before the one on the stage. */
export function canStepBack(
  transcript: readonly TranscriptEntry[],
  streaming: boolean,
): boolean {
  return previousTurn(transcript, streaming) !== undefined;
}

/** Re-speaks the reviewed turn when read aloud is on. */
function speakAt(transcript: readonly TranscriptEntry[], index: number) {
  cancelSpeech();
  const entry = transcript[index];
  if (entry?.kind === "elf" && isReadAloudOn()) speak(entry.elf, entry.text);
}

/** "Back": enters review mode, or steps one finished turn further back. */
export function stepBack(
  transcript: readonly TranscriptEntry[],
  streaming: boolean,
): void {
  const target = previousTurn(transcript, streaming);
  if (target === undefined) return;
  setCursor(target);
  speakAt(transcript, target);
}

/**
 * "Next" in review mode: steps one finished turn forward, or leaves review
 * mode when there is none.
 */
export function stepForward(transcript: readonly TranscriptEntry[]): void {
  if (cursor === null) return;
  const from = cursor;
  const target = elfIndexes(transcript).find((index) => index > from);
  if (target === undefined) {
    exitReview();
    return;
  }
  setCursor(target);
  speakAt(transcript, target);
}

/**
 * Back to live. Stops the reviewed line and clears any earlier "Next", so
 * the live turn is not skipped. Safe to call at any time.
 */
export function exitReview(): void {
  if (cursor === null) return;
  cancelSpeech();
  resetTurnSkip();
  setCursor(null);
}

/**
 * Resolves once review mode ends, or when `signal` aborts. Never rejects.
 * Resolves true if it had to wait.
 */
export function whenLive(signal: AbortSignal): Promise<boolean> {
  if (cursor === null || signal.aborted) return Promise.resolve(false);
  return new Promise((resolve) => {
    const done = () => {
      liveWaiters.delete(done);
      signal.removeEventListener("abort", done);
      resolve(true);
    };
    liveWaiters.add(done);
    signal.addEventListener("abort", done, { once: true });
  });
}
