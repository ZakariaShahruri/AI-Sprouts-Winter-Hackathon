// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setReadAloudOn, whenSpeechIdle } from "@/lib/voices";

const synth = { speaking: false, pending: false };

beforeEach(() => {
  vi.useFakeTimers();
  synth.speaking = false;
  synth.pending = false;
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

async function settled(promise: Promise<void>): Promise<boolean> {
  let done = false;
  void promise.then(() => (done = true));
  await vi.advanceTimersByTimeAsync(0);
  return done;
}

describe("whenSpeechIdle", () => {
  it("resolves at once when read aloud is off, even mid-line", async () => {
    synth.speaking = true;
    expect(await settled(whenSpeechIdle())).toBe(true);
  });

  it("resolves at once when nothing is speaking", async () => {
    setReadAloudOn(true);
    expect(await settled(whenSpeechIdle())).toBe(true);
  });

  it("waits for the current and queued lines to finish", async () => {
    setReadAloudOn(true);
    synth.speaking = true;
    synth.pending = true;
    const idle = whenSpeechIdle();
    expect(await settled(idle)).toBe(false);
    synth.speaking = false;
    await vi.advanceTimersByTimeAsync(500);
    expect(await settled(idle)).toBe(false);
    synth.pending = false;
    await vi.advanceTimersByTimeAsync(500);
    expect(await settled(idle)).toBe(true);
  });

  it("resolves on abort", async () => {
    setReadAloudOn(true);
    synth.speaking = true;
    const controller = new AbortController();
    const idle = whenSpeechIdle(controller.signal);
    expect(await settled(idle)).toBe(false);
    controller.abort();
    expect(await settled(idle)).toBe(true);
  });
});
