"use client";

import { useEffect } from "react";

import { nextTurn } from "@/components/debate/readingWait";
import {
  isReviewing,
  stepBack,
  stepForward,
} from "@/components/debate/reviewCursor";
import type { TranscriptEntry } from "@/lib/schemas";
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

/** True for a bare arrow key (right by default) pressed outside a text field. */
export function isNextKey(event: KeyboardEvent, key = "ArrowRight"): boolean {
  if (event.key !== key) return false;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
    return false;
  }
  return !isTypingTarget(event.target);
}

type ControlsProps = {
  /** An elf has the floor, or "Back" is reviewing the record. */
  visible: boolean;
  /** The record, so Back and Next can move the review cursor. */
  transcript: readonly TranscriptEntry[];
  /** True when there is a finished turn before the one on the stage. */
  canBack: boolean;
  /** A turn is still streaming in. */
  streaming: boolean;
};

/** Next: in review mode steps forward, otherwise skips the live turn. */
function goNext(transcript: readonly TranscriptEntry[]) {
  if (isReviewing()) stepForward(transcript);
  else nextTurn();
}

/** The arrow keys do what Back and Next do, while the buttons show. */
function useArrowKeys({
  visible,
  transcript,
  canBack,
  streaming,
}: ControlsProps) {
  useEffect(() => {
    if (!visible) return;
    const onKey = (event: KeyboardEvent) => {
      if (isNextKey(event)) {
        event.preventDefault();
        goNext(transcript);
      } else if (canBack && isNextKey(event, "ArrowLeft")) {
        event.preventDefault();
        stepBack(transcript, streaming);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, transcript, canBack, streaming]);
}

const CONTROL =
  "min-h-12 min-w-32 cursor-pointer border border-brass-bright px-8 py-2 text-label text-brass-bright caps hover:bg-surface-bench disabled:cursor-not-allowed disabled:opacity-50";

/**
 * "Back" and "Next". Next skips the rest of the current elf's turn; Back
 * reviews earlier turns. They show for the whole time an elf has the floor,
 * and their slot keeps its height so nothing jumps.
 */
export function NextButton(props: ControlsProps) {
  useArrowKeys(props);
  const { visible, transcript, canBack, streaming } = props;
  return (
    <div className="flex min-h-12 justify-end gap-4" data-next-slot>
      {visible && (
        <>
          <button
            type="button"
            onClick={() => stepBack(transcript, streaming)}
            disabled={!canBack}
            aria-keyshortcuts="ArrowLeft"
            className={CONTROL}
            data-back
          >
            {copy.court.back}
          </button>
          <button
            type="button"
            onClick={() => goNext(transcript)}
            aria-keyshortcuts="ArrowRight"
            className={CONTROL}
            data-next
          >
            {copy.court.next}
          </button>
        </>
      )}
    </div>
  );
}
