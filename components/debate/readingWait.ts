import { PACING, type Pacing } from "@/lib/pacing";
import { cancelSpeech, whenSpeechIdle } from "@/lib/voices";

/**
 * The pause between debate turns, so people can finish reading and the voice
 * can finish speaking. One wait at a time. "Carry on" ends it early.
 */

type Wait = { skip: () => void };

let current: Wait | null = null;
const listeners = new Set<() => void>();

function setCurrent(next: Wait | null) {
  current = next;
  for (const listener of listeners) listener();
}

/** True while the debate is waiting for people to catch up. */
export function isReadingWait(): boolean {
  return current !== null;
}

/** For useSyncExternalStore. */
export function subscribeReadingWait(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The presenter's fast-forward: ends the wait and stops the current voice. */
export function carryOn(): void {
  if (!current) return;
  cancelSpeech();
  current.skip();
}

/**
 * Waits `ms`, then until the voice is idle (capped). Resolves early on
 * carryOn() or when `signal` aborts. Never rejects.
 */
export async function waitForReading(
  ms: number,
  signal: AbortSignal,
  pacing: Pacing = PACING,
): Promise<void> {
  if (signal.aborted) return;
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
