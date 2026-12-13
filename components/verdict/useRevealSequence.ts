"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { prefersReducedMotion } from "@/components/verdict/motion";
import { REVEAL_SCHEDULE, REVEAL_STEP } from "@/components/verdict/revealSteps";
import { playGavel } from "@/lib/sound";

/**
 * Steps through the reveal on timers and calls onDone once at the end.
 * Reduced motion jumps straight to the end; skip() does the same on demand.
 */
export function useRevealSequence(onDone?: () => void) {
  const [step, setStep] = useState<number>(REVEAL_STEP.strike);
  const timers = useRef<number[]>([]);
  const onDoneRef = useRef(onDone);
  const finished = useRef(false);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  const clearTimers = useCallback(() => {
    for (const timer of timers.current) window.clearTimeout(timer);
    timers.current = [];
  }, []);

  const finish = useCallback(() => {
    clearTimers();
    setStep(REVEAL_STEP.done);
    if (finished.current) return;
    finished.current = true;
    try {
      onDoneRef.current?.();
    } catch {
      // A failing callback must not take the verdict down with it.
    }
  }, [clearTimers]);

  useEffect(() => {
    if (finished.current) return;
    const plan = prefersReducedMotion()
      ? [[0, REVEAL_STEP.done] as const]
      : REVEAL_SCHEDULE;
    timers.current = [
      window.setTimeout(playGavel, 0),
      ...plan.map(([at, next]) =>
        window.setTimeout(() => {
          if (next === REVEAL_STEP.done) finish();
          else setStep((current) => Math.max(current, next));
        }, at),
      ),
    ];
    return clearTimers;
  }, [clearTimers, finish]);

  return { step, done: step >= REVEAL_STEP.done, skip: finish };
}
