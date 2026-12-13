"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { prefersReducedMotion } from "@/components/verdict/motion";
import { REVEAL_STEP, type RevealBeat } from "@/components/verdict/revealSteps";
import { PACING } from "@/lib/pacing";
import { playGavel, playJingle, playSparkle } from "@/lib/sound";
import { isReadAloudOn, whenSpeechIdle } from "@/lib/voices";

/**
 * Steps through the reveal's beats one after another and calls onDone once
 * at the end. A beat marked waitForVoice also waits for read aloud to go
 * quiet (capped). Reduced motion jumps straight to the end; skip() does the
 * same on demand. The plan is read once, on mount.
 */
export function useRevealSequence(
  plan: readonly RevealBeat[],
  onDone?: () => void,
  onReason?: () => void,
) {
  const planRef = useRef(plan);
  const [step, setStep] = useState<number>(REVEAL_STEP.strike);
  const timers = useRef<number[]>([]);
  const onDoneRef = useRef(onDone);
  const finished = useRef(false);
  const onReasonRef = useRef(onReason);
  const reasonShown = useRef(false);

  useEffect(() => {
    onDoneRef.current = onDone;
    onReasonRef.current = onReason;
  }, [onDone, onReason]);

  /** The reason is on screen: tell the caller, once (skip also lands here). */
  const showReason = useCallback(() => {
    if (reasonShown.current) return;
    reasonShown.current = true;
    try {
      onReasonRef.current?.();
    } catch {
      // A failing callback must not take the verdict down with it.
    }
  }, []);

  const stopVoiceWait = useRef<AbortController | null>(null);

  const clearTimers = useCallback(() => {
    for (const timer of timers.current) window.clearTimeout(timer);
    timers.current = [];
    stopVoiceWait.current?.abort();
    stopVoiceWait.current = null;
  }, []);

  const finish = useCallback(() => {
    clearTimers();
    setStep(REVEAL_STEP.done);
    showReason();
    if (finished.current) return;
    finished.current = true;
    try {
      onDoneRef.current?.();
    } catch {
      // A failing callback must not take the verdict down with it.
    }
  }, [clearTimers, showReason]);

  useEffect(() => {
    if (finished.current) return;
    const later = (ms: number, run: () => void) => {
      timers.current.push(window.setTimeout(run, ms));
    };
    later(0, playGavel);
    if (prefersReducedMotion()) {
      later(0, () => {
        playJingle();
        playSparkle();
        finish();
      });
      return clearTimers;
    }

    const beats = planRef.current;
    const show = (index: number) => {
      const beat = beats[index];
      if (!beat) return;
      if (beat.step >= REVEAL_STEP.done) finish();
      else setStep((current) => Math.max(current, beat.step));
      if (beat.step === REVEAL_STEP.gift) {
        playJingle();
        showReason();
      }
      if (beat.step === REVEAL_STEP.tag) playSparkle();
      queue(index + 1);
    };
    const queue = (index: number) => {
      const beat = beats[index];
      if (!beat) return;
      later(beat.afterMs, () => {
        if (!beat.waitForVoice || !isReadAloudOn()) {
          show(index);
          return;
        }
        const stop = new AbortController();
        stopVoiceWait.current = stop;
        later(PACING.maxVoiceWaitMs, () => stop.abort());
        void whenSpeechIdle(stop.signal).then(() => {
          if (stopVoiceWait.current !== stop) return;
          stopVoiceWait.current = null;
          show(index);
        });
      });
    };
    queue(0);
    return clearTimers;
  }, [clearTimers, finish, showReason]);

  return { step, done: step >= REVEAL_STEP.done, skip: finish };
}
