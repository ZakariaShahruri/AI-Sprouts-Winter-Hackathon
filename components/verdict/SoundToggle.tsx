"use client";

import { useEffect, useSyncExternalStore } from "react";

import { revealCopy } from "@/components/verdict/revealCopy";
import {
  isSoundOn,
  setSoundOn,
  subscribeSound,
  unlockSound,
} from "@/lib/sound";

const GESTURES = ["pointerdown", "keydown", "submit"] as const;

/** Unlocks audio on the visitor's first gesture anywhere on the page. */
function useUnlockOnGesture() {
  useEffect(() => {
    const stopListening = () => {
      for (const type of GESTURES) {
        window.removeEventListener(type, unlock, true);
      }
    };
    const unlock = () => {
      unlockSound();
      stopListening();
    };
    for (const type of GESTURES) {
      window.addEventListener(type, unlock, true);
    }
    return stopListening;
  }, []);
}

/** Mute toggle for the drumroll and the gavel. On by default, remembered. */
export function SoundToggle({ className }: { className?: string }) {
  useUnlockOnGesture();
  const on = useSyncExternalStore(subscribeSound, isSoundOn, () => true);
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => setSoundOn(!on)}
      className={[
        "cursor-pointer border border-brass-bright px-4 py-1 text-label text-brass-bright caps hover:bg-surface-bench",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      data-sound-toggle
    >
      {revealCopy.sound}
      <span aria-hidden="true">
        : {on ? revealCopy.soundOn : revealCopy.soundOff}
      </span>
    </button>
  );
}
