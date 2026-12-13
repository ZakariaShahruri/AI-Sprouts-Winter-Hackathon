"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

import { isReviewing, subscribeReview } from "@/components/debate/reviewCursor";
import { cancelSpeech, speak } from "@/lib/voices";
import type { TranscriptEntry } from "@/lib/schemas";

type ReadAloudInput = {
  enabled: boolean;
  transcript: readonly TranscriptEntry[];
  /** Santa's reason, only once the reveal shows the gift. */
  verdictReason?: string;
};

/**
 * Speaks each finished elf turn in order, then Santa's reason. Cancels on
 * reset, "Ask again" (the transcript shrinks) and when switched off. Lines
 * said before the toggle went on are not replayed. While "Back" reviews the
 * record, new turns wait and are spoken on return to live.
 */
export function useReadAloud({
  enabled,
  transcript,
  verdictReason,
}: ReadAloudInput) {
  const spoken = useRef(0);
  const spokenReason = useRef<string | undefined>(undefined);
  const wasEnabled = useRef(false);
  const reviewing = useSyncExternalStore(
    subscribeReview,
    isReviewing,
    () => false,
  );

  useEffect(() => {
    if (!enabled) {
      if (wasEnabled.current) cancelSpeech();
      wasEnabled.current = false;
      return;
    }
    if (!wasEnabled.current) {
      wasEnabled.current = true;
      spoken.current = transcript.length;
      spokenReason.current = verdictReason;
      return;
    }
    if (transcript.length < spoken.current) {
      cancelSpeech();
      spoken.current = 0;
      spokenReason.current = undefined;
    }
    if (reviewing) return;
    for (; spoken.current < transcript.length; spoken.current++) {
      const entry = transcript[spoken.current];
      if (entry?.kind === "elf") speak(entry.elf, entry.text);
      if (entry?.kind === "santa") speak("santa", entry.text);
    }
    if (!verdictReason) {
      if (spokenReason.current) cancelSpeech();
      spokenReason.current = undefined;
    } else if (spokenReason.current !== verdictReason) {
      spokenReason.current = verdictReason;
      speak("santa", verdictReason);
    }
  }, [enabled, reviewing, transcript, verdictReason]);

  // Leaving the page stops the voices.
  useEffect(() => cancelSpeech, []);
}
