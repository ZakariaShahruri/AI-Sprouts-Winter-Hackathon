import type { CharacterId } from "@/lib/schemas";
import { MAX_SPEECH_CHARS } from "@/lib/voice-styles";

/**
 * Read-aloud for the debate, using OpenAI voices from /api/speak. Nothing
 * here throws: with no audio, a failing request or blocked playback, every
 * call is a no-op and the debate carries on silently.
 *
 * Lines play in order. The next line is fetched while the current one plays.
 * In replay mode, recorded lines play from /audio/replay and the API is skipped.
 */

const STORAGE_KEY = "santa-workshop:read-aloud";
const FETCH_TIMEOUT_MS = 15_000;
const REPLAY_DIR = "/audio/replay";

const listeners = new Set<() => void>();

// Preference --------------------------------------------------------------

/** Off unless the visitor switched it on. */
export function isReadAloudOn(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "on";
  } catch {
    return false;
  }
}

export function setReadAloudOn(on: boolean): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  } catch {
    // No storage: the choice lasts for this page only.
  }
  if (!on) cancelSpeech();
  for (const listener of listeners) listener();
}

/** For useSyncExternalStore. */
export function subscribeReadAloud(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Text --------------------------------------------------------------------

/** Drops *sound effects* and lowercases SHOUTED words so they aren't spelled out. */
export function cleanForSpeech(text: string): string {
  return text
    .replace(/\*[^*]*\*/g, " ")
    .replace(/\b[A-Z]{2,}\b/g, (word) => word.toLowerCase())
    .replace(/\s+/g, " ")
    .trim();
}

/** Keeps a long line under the cap, cutting at a sentence end when it can. */
export function capForSpeech(text: string): string {
  if (text.length <= MAX_SPEECH_CHARS) return text;
  const head = text.slice(0, MAX_SPEECH_CHARS);
  const lastStop = Math.max(
    head.lastIndexOf(". "),
    head.lastIndexOf("! "),
    head.lastIndexOf("? "),
  );
  return lastStop > MAX_SPEECH_CHARS / 2
    ? head.slice(0, lastStop + 1)
    : head.trimEnd();
}

/** The recorded file name for a line: character plus a hash of the spoken text. */
export function replayKey(who: CharacterId, text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `${who}-${hash.toString(16).padStart(8, "0")}`;
}

// Replay ------------------------------------------------------------------

function isReplayMode(): boolean {
  try {
    return (
      process.env.NEXT_PUBLIC_FORCE_DEMO_MODE === "1" ||
      new URLSearchParams(window.location.search).get("replay") === "1"
    );
  } catch {
    return false;
  }
}

let manifest: Promise<ReadonlySet<string>> | undefined;

function recordedKeys(): Promise<ReadonlySet<string>> {
  manifest ??= fetch(`${REPLAY_DIR}/manifest.json`)
    .then((response) => (response.ok ? response.json() : []))
    .then((keys: unknown) =>
      Array.isArray(keys) ? new Set(keys.map(String)) : new Set<string>(),
    )
    .catch(() => new Set<string>());
  return manifest;
}

// Queue -------------------------------------------------------------------

type Line = {
  who: CharacterId;
  text: string;
  controller: AbortController;
  /** Object or file URL to play, or null when there is no audio. */
  audio?: Promise<string | null>;
  objectUrl?: string;
};

let queue: Line[] = [];
let current: { audio: HTMLAudioElement; stop: () => void } | undefined;
let playing = false;
/** Bumped by every cancel so a stale player loop knows to bow out. */
let epoch = 0;
let idleWaiters: Array<() => void> = [];

function isIdle(): boolean {
  return queue.length === 0 && !playing;
}

function flushIdle(): void {
  if (!isIdle()) return;
  const waiters = idleWaiters;
  idleWaiters = [];
  for (const resolve of waiters) resolve();
}

async function fetchFromApi(line: Line): Promise<string | null> {
  const timer = setTimeout(() => line.controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch("/api/speak", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ character: line.who, text: line.text }),
      signal: line.controller.signal,
    });
    if (response.status !== 200) return null;
    const blob = await response.blob();
    if (blob.size === 0) return null;
    line.objectUrl = URL.createObjectURL(blob);
    return line.objectUrl;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function resolveAudio(line: Line): Promise<string | null> {
  const key = replayKey(line.who, line.text);
  if ((await recordedKeys()).has(key)) return `${REPLAY_DIR}/${key}.mp3`;
  if (isReplayMode()) return null;
  return fetchFromApi(line);
}

/** Starts fetching the current line and the one after it. */
function prefetch(): void {
  for (const line of queue.slice(0, 2)) {
    line.audio ??= resolveAudio(line);
  }
}

function release(line: Line): void {
  if (line.objectUrl) URL.revokeObjectURL(line.objectUrl);
}

function playUrl(url: string): Promise<void> {
  return new Promise((resolve) => {
    try {
      const audio = new Audio(url);
      const done = () => resolve();
      current = { audio, stop: done };
      audio.addEventListener("ended", done, { once: true });
      audio.addEventListener("error", done, { once: true });
      audio.play().catch(done);
    } catch {
      resolve();
    }
  });
}

async function pump(): Promise<void> {
  if (playing) return;
  playing = true;
  const mine = epoch;
  while (queue.length > 0) {
    prefetch();
    const line = queue[0];
    if (!line) break;
    const url = await line.audio;
    if (mine !== epoch) return; // cancelled: a newer loop owns the state
    if (url) await playUrl(url);
    if (mine !== epoch) return;
    current = undefined;
    queue.shift();
    release(line);
  }
  playing = false;
  flushIdle();
}

/** Queues a line in the character's voice. Lines play in order. */
export function speak(who: CharacterId, text: string): void {
  if (typeof window === "undefined" || typeof Audio === "undefined") return;
  const clean = capForSpeech(cleanForSpeech(text));
  if (!clean) return;
  queue.push({ who, text: clean, controller: new AbortController() });
  prefetch();
  void pump();
}

const IDLE_POLL_MS = 250;

function speechBusy(): boolean {
  if (!isSpeechSupported() || !isReadAloudOn()) return false;
  try {
    return window.speechSynthesis.speaking || window.speechSynthesis.pending;
  } catch {
    return false;
  }
}

/**
 * Resolves once nothing is speaking: at once when read aloud is off, and
 * at once on abort. Never rejects.
 */
export function whenSpeechIdle(signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal?.aborted || !speechBusy()) {
      resolve();
      return;
    }
    const finish = () => {
      window.clearInterval(timer);
      signal?.removeEventListener("abort", finish);
      resolve();
    };
    const timer = window.setInterval(() => {
      if (!speechBusy()) finish();
    }, IDLE_POLL_MS);
    signal?.addEventListener("abort", finish, { once: true });
  });
}

/** Stops the current line and empties the queue. */
export function cancelSpeech(): void {
  const dropped = queue;
  queue = [];
  for (const line of dropped) {
    line.controller.abort();
    release(line);
  }
  try {
    current?.audio.pause();
  } catch {
    // Nothing to stop.
  }
  current?.stop();
  current = undefined;
  epoch++;
  playing = false;
  flushIdle();
}

/**
 * Resolves when nothing is queued or playing, and at once when read aloud is
 * off. Also resolves if the signal aborts, so callers never hang.
 */
export function whenSpeechIdle(signal?: AbortSignal): Promise<void> {
  if (!isReadAloudOn() || isIdle() || signal?.aborted) return Promise.resolve();
  return new Promise((resolve) => {
    const finish = () => {
      signal?.removeEventListener("abort", finish);
      resolve();
    };
    idleWaiters.push(finish);
    signal?.addEventListener("abort", finish, { once: true });
  });
}
