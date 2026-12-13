// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  carryOn,
  isReadingWait,
  subscribeReadingWait,
  waitForReading,
} from "@/components/debate/readingWait";
import { READING_PACE } from "@/lib/pacing";
import { setReadAloudOn } from "@/lib/voices";

const synth = { speaking: false, pending: false, cancel: vi.fn() };

beforeEach(() => {
  vi.useFakeTimers();
  synth.speaking = false;
  synth.cancel.mockReset();
  vi.stubGlobal("SpeechSynthesisUtterance", class {});
  Object.defineProperty(window, "speechSynthesis", {
    configurable: true,
    value: synth,
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(window, "speechSynthesis");
  window.localStorage.clear();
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
    setReadAloudOn(true);
    synth.speaking = true;
    const wait = track(
      waitForReading(1000, new AbortController().signal, READING_PACE),
    );
    await vi.advanceTimersByTimeAsync(5000);
    expect(wait.done).toBe(false);
    await vi.advanceTimersByTimeAsync(READING_PACE.maxVoiceWaitMs);
    expect(wait.done).toBe(true);
  });

  it("carries on at once and stops the voice", async () => {
    setReadAloudOn(true);
    synth.speaking = true;
    const wait = track(
      waitForReading(9000, new AbortController().signal, READING_PACE),
    );
    carryOn();
    await vi.advanceTimersByTimeAsync(0);
    expect(wait.done).toBe(true);
    expect(synth.cancel).toHaveBeenCalled();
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
    expect(synth.cancel).not.toHaveBeenCalled();
  });
});
