// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  carryOn,
  isReadingWait,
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

  it("carries on at once and stops the voice", async () => {
    voice.busy = true;
    const wait = track(
      waitForReading(9000, new AbortController().signal, READING_PACE),
    );
    carryOn();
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

  it("does nothing when carrying on with no wait", () => {
    carryOn();
    expect(cancel).not.toHaveBeenCalled();
  });
});
