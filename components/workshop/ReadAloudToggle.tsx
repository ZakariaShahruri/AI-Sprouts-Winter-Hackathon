"use client";

import { useSyncExternalStore } from "react";

import {
  isReadAloudOn,
  isSpeechSupported,
  setReadAloudOn,
  subscribeReadAloud,
} from "@/lib/voices";

/** Read the preference from a store so the server render stays quiet. */
export function useReadAloudOn(): boolean {
  return useSyncExternalStore(subscribeReadAloud, isReadAloudOn, () => false);
}

const noSubscribe = () => () => {};

/** "Read aloud" switch. Off by default; hidden without speech support. */
export function ReadAloudToggle({ className }: { className?: string }) {
  const supported = useSyncExternalStore(
    noSubscribe,
    isSpeechSupported,
    () => false,
  );
  const on = useReadAloudOn();
  if (!supported) return null;
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => setReadAloudOn(!on)}
      className={[
        "cursor-pointer border border-brass-bright px-4 py-1 text-label text-brass-bright caps hover:bg-surface-bench",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      data-read-aloud-toggle
    >
      Read aloud
      <span aria-hidden="true">: {on ? "on" : "off"}</span>
    </button>
  );
}
