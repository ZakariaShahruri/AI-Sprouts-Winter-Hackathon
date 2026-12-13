import { afterEach, describe, expect, it, vi } from "vitest";

import {
  isSoundOn,
  playDrumroll,
  playGavel,
  resetSoundForTests,
  setSoundOn,
  subscribeSound,
  unlockSound,
} from "@/lib/sound";

function fakeStorage(): Storage {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => void store.set(key, value),
    removeItem: (key) => void store.delete(key),
    clear: () => store.clear(),
    key: () => null,
    get length() {
      return store.size;
    },
  };
}

afterEach(() => {
  resetSoundForTests();
  vi.unstubAllGlobals();
});

describe("sound", () => {
  it("is a quiet no-op with no window at all", () => {
    expect(() => {
      unlockSound();
      playGavel();
      playDrumroll()();
      setSoundOn(false);
    }).not.toThrow();
    expect(isSoundOn()).toBe(true);
  });

  it("never throws when the browser has no AudioContext", () => {
    vi.stubGlobal("window", { localStorage: fakeStorage() });
    expect(() => {
      unlockSound();
      playGavel();
      const stop = playDrumroll();
      stop();
      stop();
    }).not.toThrow();
  });

  it("never throws when creating an AudioContext fails", () => {
    vi.stubGlobal("window", {
      localStorage: fakeStorage(),
      AudioContext: class {
        constructor() {
          throw new Error("blocked");
        }
      },
    });
    expect(() => {
      unlockSound();
      playGavel();
      playDrumroll()();
    }).not.toThrow();
  });

  it("does not make a context before a user gesture", () => {
    const created = vi.fn();
    vi.stubGlobal("window", {
      localStorage: fakeStorage(),
      AudioContext: class {
        constructor() {
          created();
        }
      },
    });
    playGavel();
    playDrumroll();
    expect(created).not.toHaveBeenCalled();
  });

  it("defaults to on, remembers off, and tells subscribers", () => {
    vi.stubGlobal("window", { localStorage: fakeStorage() });
    const listener = vi.fn();
    subscribeSound(listener);
    expect(isSoundOn()).toBe(true);
    setSoundOn(false);
    expect(isSoundOn()).toBe(false);
    expect(listener).toHaveBeenCalledOnce();
    setSoundOn(true);
    expect(isSoundOn()).toBe(true);
  });

  it("stays on when storage is unavailable", () => {
    vi.stubGlobal("window", {
      get localStorage(): Storage {
        throw new Error("denied");
      },
    });
    expect(() => setSoundOn(false)).not.toThrow();
    expect(isSoundOn()).toBe(true);
  });
});
