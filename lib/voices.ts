import { CHARACTERS } from "@/lib/characters";
import type { CharacterId } from "@/lib/schemas";

/**
 * Read-aloud for the debate, using the browser's built-in speech. Nothing
 * here throws: with no speech support, no voices or a failing utterance,
 * every call is a no-op and the debate carries on silently.
 */

const STORAGE_KEY = "santa-workshop:read-aloud";
const CHARACTER_ORDER: readonly CharacterId[] = [
  "bolt",
  "holly",
  "jinx",
  "santa",
];

const listeners = new Set<() => void>();

export function isSpeechSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof SpeechSynthesisUtterance !== "undefined"
  );
}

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

// Voices ------------------------------------------------------------------

/** Gives each character their own English voice when enough exist. */
export function pickVoice(
  voices: readonly SpeechSynthesisVoice[],
  who: CharacterId,
): SpeechSynthesisVoice | undefined {
  const english = voices.filter((voice) =>
    voice.lang?.toLowerCase().startsWith("en"),
  );
  if (english.length === 0) return undefined;
  // Fewer voices than characters means sharing: pitch and rate still differ.
  return english[CHARACTER_ORDER.indexOf(who) % english.length];
}

function allVoices(): SpeechSynthesisVoice[] {
  try {
    return window.speechSynthesis.getVoices();
  } catch {
    return [];
  }
}

/** Queues a line in the character's voice. The browser plays lines in order. */
export function speak(who: CharacterId, text: string): void {
  if (!isSpeechSupported()) return;
  const clean = cleanForSpeech(text);
  if (!clean) return;
  try {
    const utterance = new SpeechSynthesisUtterance(clean);
    const { pitch, rate } = CHARACTERS[who].voice;
    utterance.pitch = pitch;
    utterance.rate = rate;
    utterance.lang = "en-US";
    const voice = pickVoice(allVoices(), who);
    if (voice) utterance.voice = voice;
    window.speechSynthesis.speak(utterance);
  } catch {
    // A missing or broken voice must never stop the debate.
  }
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
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Nothing to stop.
  }
}
