/**
 * How fast the hearing moves. Every timing a person has to read along with
 * lives here so it is easy to tune. Pure: no timers, no DOM.
 */

export type Pacing = {
  /** Typewriter speed for an elf's words. */
  typeCharsPerSecond: number;
  /** Pause after a turn is typed, before the next one starts. */
  beatMs: number;
  /** Shortest and longest time a turn holds the floor, typing included. */
  minTurnMs: number;
  maxTurnMs: number;
  /** Longest wait for a voice line to finish before carrying on anyway. */
  maxVoiceWaitMs: number;
  /** Reading speed for the verdict, and its shortest and longest holds. */
  readCharsPerSecond: number;
  minReadMs: number;
  maxReadMs: number;
};

/** The pace for a person presenting on a call. */
export const READING_PACE: Pacing = Object.freeze({
  typeCharsPerSecond: 18,
  beatMs: 1200,
  minTurnMs: 6000,
  maxTurnMs: 18000,
  maxVoiceWaitMs: 30000,
  readCharsPerSecond: 18,
  minReadMs: 2500,
  maxReadMs: 10000,
});

/** For e2e and quick local runs: everything shows almost at once. */
export const FAST_PACE: Pacing = Object.freeze({
  typeCharsPerSecond: 2000,
  beatMs: 0,
  minTurnMs: 0,
  maxTurnMs: 0,
  maxVoiceWaitMs: 30000,
  readCharsPerSecond: 2000,
  minReadMs: 600,
  maxReadMs: 600,
});

type PaceEnv = { NEXT_PUBLIC_FAST_PACE?: string; NODE_ENV?: string };

/** Fast when NEXT_PUBLIC_FAST_PACE=1, and in unit tests. Never by default. */
export function isFastPace(env: PaceEnv): boolean {
  return env.NEXT_PUBLIC_FAST_PACE === "1" || env.NODE_ENV === "test";
}

export const PACING: Pacing = isFastPace({
  // Spelled out so Next.js inlines them at build time.
  NEXT_PUBLIC_FAST_PACE: process.env.NEXT_PUBLIC_FAST_PACE,
  NODE_ENV: process.env.NODE_ENV,
})
  ? FAST_PACE
  : READING_PACE;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** How long the typewriter takes to type this many characters. */
export function typingMs(length: number, pacing: Pacing = PACING): number {
  return (Math.max(0, length) * 1000) / pacing.typeCharsPerSecond;
}

/** How many characters the typewriter adds in this much time. */
export function charsIn(elapsedMs: number, pacing: Pacing = PACING): number {
  return (Math.max(0, elapsedMs) * pacing.typeCharsPerSecond) / 1000;
}

/** How long a turn of this length holds the floor, from when it starts. */
export function turnHoldMs(length: number, pacing: Pacing = PACING): number {
  return clamp(
    typingMs(length, pacing) + pacing.beatMs,
    pacing.minTurnMs,
    pacing.maxTurnMs,
  );
}

/** What is left of a turn's hold at `now`, for a turn that began at `startedAt`. */
export function remainingTurnMs(
  length: number,
  startedAt: number,
  now: number,
  pacing: Pacing = PACING,
): number {
  return Math.max(0, startedAt + turnHoldMs(length, pacing) - now);
}

/** How long to leave text of this length on screen before moving on. */
export function readingHoldMs(length: number, pacing: Pacing = PACING): number {
  return clamp(
    (Math.max(0, length) * 1000) / pacing.readCharsPerSecond,
    pacing.minReadMs,
    pacing.maxReadMs,
  );
}
