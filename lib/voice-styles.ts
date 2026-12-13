import type { CharacterId } from "@/lib/schemas";

/**
 * How each character sounds when read aloud with OpenAI text-to-speech.
 * Shared by the speak route and the replay audio script.
 */

/** Cheapest OpenAI speech model that takes style instructions. */
export const SPEECH_MODEL = "gpt-4o-mini-tts";

/** Longest line the speak route will voice. */
export const MAX_SPEECH_CHARS = 600;

export type VoiceStyle = { voice: string; instructions: string };

const WARM = "Always friendly and warm, never whispery or spooky.";

export const VOICE_STYLES: { readonly [C in CharacterId]: VoiceStyle } = {
  bolt: {
    voice: "ash",
    instructions: `A proud workshop foreman: brisk, precise and clear, with a confident, cheerful clip. ${WARM}`,
  },
  holly: {
    voice: "coral",
    instructions: `Warm, gentle and heartfelt, like a kind friend by the fire. Soft but clearly spoken. ${WARM}`,
  },
  jinx: {
    voice: "nova",
    instructions: `Gleeful, quick and mischievous, cheeky but kind, with a giggle in the voice and lively energy. ${WARM}`,
  },
  santa: {
    voice: "onyx",
    instructions: `Deep, jolly and unhurried, a kindly judge with a twinkle. Slow and rich, with a hearty warmth. ${WARM}`,
  },
};
