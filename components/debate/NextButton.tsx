"use client";

import { useEffect } from "react";

import { nextTurn } from "@/components/debate/readingWait";
import { copy } from "@/lib/copy";

/** True when a key press belongs to a text field, not the page. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  );
}

/** True for a bare right arrow pressed outside a text field. */
export function isNextKey(event: KeyboardEvent): boolean {
  if (event.key !== "ArrowRight") return false;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
    return false;
  }
  return !isTypingTarget(event.target);
}

/** The right arrow does what "Next" does, while the button shows. */
function useNextKey(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (event: KeyboardEvent) => {
      if (!isNextKey(event)) return;
      event.preventDefault();
      nextTurn();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled]);
}

/**
 * "Next": skips the rest of the current elf's turn. Shows for the whole time
 * an elf has the floor. Its slot keeps its height so nothing jumps.
 */
export function NextButton({ visible }: { visible: boolean }) {
  useNextKey(visible);
  return (
    <div className="flex min-h-12 justify-end" data-next-slot>
      {visible && (
        <button
          type="button"
          onClick={nextTurn}
          aria-keyshortcuts="ArrowRight"
          className="min-h-12 min-w-32 cursor-pointer border border-brass-bright px-8 py-2 text-label text-brass-bright caps hover:bg-surface-bench"
          data-next
        >
          {copy.court.next}
        </button>
      )}
    </div>
  );
}
