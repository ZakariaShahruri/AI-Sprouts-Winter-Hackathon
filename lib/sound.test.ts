import { afterEach, describe, expect, it, vi } from "vitest";

import {
  isSoundOn,
  playDrumroll,
  playCheer,
  playGavel,
  playJingle,
  playSparkle,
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

/** A fake AudioContext that records what plays. */
function fakeAudio(options: { fetchOk?: boolean; decodeFails?: boolean } = {}) {
  const sources: {
    loop: boolean;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
  }[] = [];
  const oscillators = vi.fn();
  const param = () => ({
    value: 1,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
  });
  class FakeContext {
    state = "running";
    currentTime = 0;
    sampleRate = 44100;
    destination = {};
    resume = () => Promise.resolve();
    decodeAudioData = vi.fn(async () => {
      if (options.decodeFails) throw new Error("bad audio");
      return {} as AudioBuffer;
    });
    createBufferSource() {
      const source = {
        buffer: null as unknown,
        loop: false,
        start: vi.fn(),
        stop: vi.fn(),
        connect: (next: unknown) => next,
      };
      sources.push(source);
      return source;
    }
    createGain() {
      return { gain: param(), connect: (next: unknown) => next };
    }
    createOscillator() {
      oscillators();
      return {
        type: "",
        frequency: param(),
        start: vi.fn(),
        stop: vi.fn(),
        connect: (next: unknown) => next,
      };
    }
    createBiquadFilter() {
      return { frequency: param(), Q: param(), connect: (n: unknown) => n };
    }
    createBuffer() {
      return { getChannelData: () => new Float32Array(4) };
    }
  }
  const fetchMock = vi.fn(async () => ({
    ok: options.fetchOk ?? true,
    status: 200,
    arrayBuffer: async () => new ArrayBuffer(8),
  }));
  vi.stubGlobal("window", {
    localStorage: fakeStorage(),
    AudioContext: FakeContext,
  });
  vi.stubGlobal("fetch", fetchMock);
  return { sources, oscillators, fetchMock };
}

async function settle() {
  await vi.waitFor(() => undefined);
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe("sound samples", () => {
  it("fetches and decodes each file once, then plays from the cache", async () => {
    const { sources, fetchMock } = fakeAudio();
    unlockSound();
    await settle();
    expect(fetchMock).toHaveBeenCalledTimes(5);
    unlockSound();
    playGavel();
    playGavel();
    await settle();
    expect(fetchMock).toHaveBeenCalledTimes(5);
    expect(sources).toHaveLength(2);
    expect(sources[0]!.start).toHaveBeenCalled();
  });

  it("falls back to the synth when a file fails to load", async () => {
    const { sources, oscillators } = fakeAudio({ fetchOk: false });
    unlockSound();
    await settle();
    playJingle();
    expect(oscillators).toHaveBeenCalled();
    expect(sources).toHaveLength(0);
  });

  it("falls back to the synth when decoding fails", async () => {
    const { oscillators } = fakeAudio({ decodeFails: true });
    unlockSound();
    await settle();
    expect(() => {
      playSparkle();
      playGavel();
    }).not.toThrow();
    expect(oscillators).toHaveBeenCalled();
  });

  it("plays a synth sound while a file is still loading", () => {
    const { oscillators } = fakeAudio();
    unlockSound();
    playSparkle();
    expect(oscillators).toHaveBeenCalled();
  });

  it("loops the drumroll until stopped, fading out once", async () => {
    const { sources } = fakeAudio();
    unlockSound();
    await settle();
    const stop = playDrumroll();
    const roll = sources.at(-1)!;
    expect(roll.loop).toBe(true);
    expect(roll.stop).not.toHaveBeenCalled();
    stop();
    stop();
    expect(roll.stop).toHaveBeenCalledOnce();
  });

  it("stops a looping drumroll when sound is switched off", async () => {
    const { sources } = fakeAudio();
    unlockSound();
    await settle();
    playDrumroll();
    setSoundOn(false);
    expect(sources.at(-1)!.stop).toHaveBeenCalledOnce();
  });

  it("plays nothing when sound is off", async () => {
    const { sources, oscillators } = fakeAudio();
    unlockSound();
    await settle();
    setSoundOn(false);
    playJingle();
    playCheer();
    expect(sources).toHaveLength(0);
    expect(oscillators).not.toHaveBeenCalled();
  });

  it("lets a cheer through at most once every 600 ms", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      const { sources } = fakeAudio();
      unlockSound();
      vi.useRealTimers();
      await settle();
      vi.useFakeTimers({ toFake: ["Date"] });
      playCheer();
      playCheer();
      expect(sources).toHaveLength(1);
      vi.advanceTimersByTime(601);
      playCheer();
      expect(sources).toHaveLength(2);
    } finally {
      vi.useRealTimers();
    }
  });
});
