"use client";

import { useSyncExternalStore } from "react";

import { copy } from "@/lib/copy";
import {
  isReadAloudOn,
  setReadAloudOn,
  subscribeReadAloud,
} from "@/lib/voices";

/** Read the preference from a store so the server render stays quiet. */
export function useReadAloudOn(): boolean {
  return useSyncExternalStore(subscribeReadAloud, isReadAloudOn, () => false);
}

/** "Read aloud" switch. Off by default. */
export function ReadAloudToggle({ className }: { className?: string }) {
  const on = useReadAloudOn();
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
      {copy.readAloud.label}
      <span aria-hidden="true">
        : {on ? copy.readAloud.on : copy.readAloud.off}
      </span>
    </button>
  );
}
