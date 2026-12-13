// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  isReadingWait,
  isTurnSkipped,
  nextTurn,
  resetTurnSkip,
  SKIP_SETTLE_MS,
  subscribeReadingWait,
  waitForReading,
} from "@/components/debate/readingWait";
import { READING_PACE } from "@/lib/pacing";

const voice = vi.hoisted(() => ({
  busy: false,
  release: () => {},
  cancelSpeech: (() => {}) as () => void,
}));

vi.mock("@/lib/voices", () => ({
  cancelSpeech: () => voice.cancelSpeech(),
  whenSpeechIdle: (signal?: AbortSignal) =>
    voice.busy
      ? new Promise<void>((resolve) => {
          voice.release = resolve;
          signal?.addEventListener("abort", () => resolve(), { once: true });
        })
      : Promise.resolve(),
}));

const cancel = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  voice.busy = false;
  cancel.mockReset();
  voice.cancelSpeech = cancel;
});

afterEach(() => {
  resetTurnSkip();
  vi.useRealTimers();
});

function track(promise: Promise<void>) {
  const state = { done: false };
  void promise.then(() => (state.done = true));
  return state;
}

describe("waitForReading", () => {
  it("waits the reading time and shows the wait meanwhile", async () => {
    const listener = vi.fn();
    const unsubscribe = subscribeReadingWait(listener);
    const wait = track(
      waitForReading(5000, new AbortController().signal, READING_PACE),
    );
    expect(isReadingWait()).toBe(true);
    await vi.advanceTimersByTimeAsync(4999);
    expect(wait.done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(wait.done).toBe(true);
    expect(isReadingWait()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
  });

  it("then waits for the voice, up to a cap", async () => {
    voice.busy = true;
    const wait = track(
      waitForReading(1000, new AbortController().signal, READING_PACE),
    );
    await vi.advanceTimersByTimeAsync(5000);
    expect(wait.done).toBe(false);
    await vi.advanceTimersByTimeAsync(READING_PACE.maxVoiceWaitMs);
    expect(wait.done).toBe(true);
  });

  it("moves on at once mid-voice and stops the voice", async () => {
    voice.busy = true;
    const wait = track(
      waitForReading(9000, new AbortController().signal, READING_PACE),
    );
    await vi.advanceTimersByTimeAsync(9500);
    expect(wait.done).toBe(false);
    nextTurn();
    await vi.advanceTimersByTimeAsync(0);
    expect(wait.done).toBe(true);
    expect(cancel).toHaveBeenCalled();
    expect(isReadingWait()).toBe(false);
  });

  it("ends at once on abort", async () => {
    const controller = new AbortController();
    const wait = track(waitForReading(9000, controller.signal, READING_PACE));
    controller.abort();
    await vi.advanceTimersByTimeAsync(0);
    expect(wait.done).toBe(true);
    expect(isReadingWait()).toBe(false);
  });

  it("skipped mid-stream: no wait, and the turn's voice line is dropped", async () => {
    nextTurn();
    expect(isTurnSkipped()).toBe(true);
    cancel.mockClear();
    const wait = track(
      waitForReading(9000, new AbortController().signal, READING_PACE),
    );
    expect(isReadingWait()).toBe(false);
    await vi.advanceTimersByTimeAsync(SKIP_SETTLE_MS - 1);
    expect(wait.done).toBe(false);
    expect(cancel).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(wait.done).toBe(true);
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it("stops the voice and marks the turn skipped until reset", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeReadingWait(listener);
    nextTurn();
    nextTurn();
    expect(cancel).toHaveBeenCalledTimes(2);
    expect(isTurnSkipped()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    resetTurnSkip();
    expect(isTurnSkipped()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
  });
});
