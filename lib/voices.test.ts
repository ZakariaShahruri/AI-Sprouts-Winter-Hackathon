// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  cancelSpeech,
  capForSpeech,
  cleanForSpeech,
  isReadAloudOn,
  replayKey,
  setReadAloudOn,
  speak,
  whenSpeechIdle,
} from "@/lib/voices";

type Played = { url: string; paused: boolean; finish: () => void };

let played: Played[];
let fetchMock: ReturnType<typeof vi.fn>;

class AudioStub {
  private handlers = new Map<string, () => void>();
  private record: Played;
  constructor(url: string) {
    this.record = {
      url,
      paused: false,
      finish: () => this.handlers.get("ended")?.(),
    };
    played.push(this.record);
  }
  addEventListener(name: string, fn: () => void) {
    this.handlers.set(name, fn);
  }
  play() {
    return Promise.resolve();
  }
  pause() {
    this.record.paused = true;
  }
}

const mp3 = () => new Response(new Blob(["x"]), { status: 200 });
const flush = () => new Promise((r) => setTimeout(r, 0));
const isManifest = (url: unknown) => String(url).endsWith("manifest.json");

beforeEach(() => {
  played = [];
  fetchMock = vi.fn(async (url: string) =>
    isManifest(url) ? new Response("[]") : mp3(),
  );
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("Audio", AudioStub);
  vi.spyOn(URL, "createObjectURL").mockImplementation(() => "blob:x");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  window.localStorage.setItem("santa-workshop:read-aloud", "on");
});

afterEach(() => {
  cancelSpeech();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const apiBodies = () =>
  fetchMock.mock.calls
    .filter(([url]) => url === "/api/speak")
    .map(([, init]) => JSON.parse(String(init?.body)) as { text: string });

describe("text helpers", () => {
  it("strips sound effects and lowercases shouting", () => {
    expect(cleanForSpeech("*jingles* This is AMAZING, I say!")).toBe(
      "This is amazing, I say!",
    );
  });

  it("caps long lines at a sentence end", () => {
    const capped = capForSpeech("Short one. ".repeat(80));
    expect(capped.length).toBeLessThanOrEqual(600);
    expect(capped.endsWith(".")).toBe(true);
  });

  it("keys lines by character and text", () => {
    expect(replayKey("bolt", "hi")).toBe(replayKey("bolt", "hi"));
    expect(replayKey("bolt", "hi")).not.toBe(replayKey("holly", "hi"));
    expect(replayKey("bolt", "hi")).toMatch(/^bolt-[0-9a-f]{8}$/);
  });
});

describe("preference", () => {
  it("is off until switched on", () => {
    window.localStorage.clear();
    expect(isReadAloudOn()).toBe(false);
    setReadAloudOn(true);
    expect(isReadAloudOn()).toBe(true);
  });
});

describe("queue", () => {
  it("plays in order and prefetches only the next line", async () => {
    speak("bolt", "one");
    speak("holly", "two");
    speak("jinx", "three");
    await flush();
    expect(played).toHaveLength(1);
    expect(apiBodies().map((b) => b.text)).toEqual(["one", "two"]);
    played[0]?.finish();
    await flush();
    expect(played).toHaveLength(2);
    expect(apiBodies().map((b) => b.text)).toEqual(["one", "two", "three"]);
  });

  it("cancel stops the line and drops the queue", async () => {
    speak("bolt", "one");
    speak("holly", "two");
    await flush();
    cancelSpeech();
    await flush();
    expect(played[0]?.paused).toBe(true);
    expect(played).toHaveLength(1);
    await expect(whenSpeechIdle()).resolves.toBeUndefined();
  });

  it("works again after a cancel", async () => {
    speak("bolt", "one");
    await flush();
    cancelSpeech();
    speak("holly", "fresh");
    await flush();
    expect(played).toHaveLength(2);
  });

  it("switching read aloud off cancels", async () => {
    speak("bolt", "one");
    await flush();
    setReadAloudOn(false);
    expect(played[0]?.paused).toBe(true);
  });
});

describe("whenSpeechIdle", () => {
  it("resolves at once when read aloud is off", async () => {
    speak("bolt", "one");
    await flush();
    window.localStorage.setItem("santa-workshop:read-aloud", "off");
    await expect(whenSpeechIdle()).resolves.toBeUndefined();
  });

  it("waits for the queue to finish", async () => {
    speak("bolt", "one");
    await flush();
    let done = false;
    void whenSpeechIdle().then(() => (done = true));
    await flush();
    expect(done).toBe(false);
    played[0]?.finish();
    await flush();
    expect(done).toBe(true);
  });

  it("resolves when its signal aborts", async () => {
    speak("bolt", "one");
    await flush();
    const controller = new AbortController();
    const waiting = whenSpeechIdle(controller.signal);
    controller.abort();
    await expect(waiting).resolves.toBeUndefined();
  });

  it("resolves when nothing is queued", async () => {
    await expect(whenSpeechIdle()).resolves.toBeUndefined();
  });
});

describe("fallbacks", () => {
  it("skips a line the API answers 204 for and carries on", async () => {
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (isManifest(url)) return new Response("[]");
      const { text } = JSON.parse(String(init?.body)) as { text: string };
      return text === "silent" ? new Response(null, { status: 204 }) : mp3();
    });
    speak("bolt", "silent");
    speak("holly", "loud");
    await flush();
    await flush();
    expect(played).toHaveLength(1);
  });

  it("skips a line when fetch throws", async () => {
    fetchMock.mockImplementation(async (url: string) => {
      if (isManifest(url)) return new Response("[]");
      throw new Error("offline");
    });
    speak("bolt", "one");
    await flush();
    await flush();
    expect(played).toHaveLength(0);
    await expect(whenSpeechIdle()).resolves.toBeUndefined();
  });
});

describe("replay audio", () => {
  it("plays the recorded file and skips the API", async () => {
    vi.resetModules(); // the manifest is cached per module
    const fresh = await import("@/lib/voices");
    const key = fresh.replayKey("bolt", "recorded line");
    fetchMock.mockImplementation(async (url: string) =>
      isManifest(url) ? new Response(JSON.stringify([key])) : mp3(),
    );
    fresh.speak("bolt", "recorded line");
    await flush();
    await flush();
    expect(played[0]?.url).toBe(`/audio/replay/${key}.mp3`);
    expect(apiBodies()).toHaveLength(0);
  });
});
