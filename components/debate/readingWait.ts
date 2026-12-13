import { PACING, type Pacing } from "@/lib/pacing";
import { cancelSpeech, whenSpeechIdle } from "@/lib/voices";

/**
 * The pause between debate turns, so people can finish reading and the voice
 * can finish speaking. One wait at a time. "Next" skips the rest of the turn:
 * the voice stops, the text shows in full and the wait is dropped.
 */

type Wait = { skip: () => void };

/** How long a skipped turn waits for its voice line to be queued, to drop it. */
export const SKIP_SETTLE_MS = 150;

let current: Wait | null = null;
let skipped = false;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

function setCurrent(next: Wait | null) {
  current = next;
  notify();
}

/** True while the debate is waiting for people to catch up. */
export function isReadingWait(): boolean {
  return current !== null;
}

/** True once "Next" was pressed for the current turn. */
export function isTurnSkipped(): boolean {
  return skipped;
}

/** For useSyncExternalStore, for both the wait and the skip. */
export function subscribeReadingWait(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * "Next": stops the current voice, shows the turn in full and ends the wait.
 * A turn still streaming finishes its stream, then moves on with no wait.
 */
export function nextTurn(): void {
  cancelSpeech();
  if (!skipped) {
    skipped = true;
    notify();
  }
  current?.skip();
}

/** Clears the skip. Called as each turn starts and on reset. */
export function resetTurnSkip(): void {
  if (!skipped) return;
  skipped = false;
  notify();
}

/**
 * Waits `ms`, then until the voice is idle (capped). Resolves early on
 * nextTurn() or when `signal` aborts. Never rejects. A turn skipped before
 * the wait only pauses long enough to drop its own voice line.
 */
export async function waitForReading(
  ms: number,
  signal: AbortSignal,
  pacing: Pacing = PACING,
): Promise<void> {
  if (signal.aborted) return;
  if (skipped) {
    await dropSkippedVoice(signal);
    return;
  }
  const stop = new AbortController();
  const end = () => stop.abort();
  const wait: Wait = { skip: end };
  signal.addEventListener("abort", end, { once: true });
  setCurrent(wait);
  try {
    await sleep(ms, stop.signal);
    if (stop.signal.aborted) return;
    const cap = window.setTimeout(end, pacing.maxVoiceWaitMs);
    await whenSpeechIdle(stop.signal);
    window.clearTimeout(cap);
  } finally {
    signal.removeEventListener("abort", end);
    if (current === wait) setCurrent(null);
  }
}

/**
 * The finished turn's voice line is queued once React renders it, just after
 * the turn lands. Waits for that, then stops it, so the next voice is alone.
 */
async function dropSkippedVoice(signal: AbortSignal): Promise<void> {
  await sleep(SKIP_SETTLE_MS, signal);
  if (!signal.aborted) cancelSpeech();
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (ms <= 0 || signal.aborted) {
      resolve();
      return;
    }
    const done = () => {
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(done, ms);
    signal.addEventListener("abort", done, { once: true });
  });
}
