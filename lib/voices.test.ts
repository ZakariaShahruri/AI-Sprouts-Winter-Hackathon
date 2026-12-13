// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  cancelSpeech,
  cleanForSpeech,
  isReadAloudOn,
  pickVoice,
  setReadAloudOn,
  speak,
} from "@/lib/voices";

const spoken: SpeechSynthesisUtterance[] = [];
const cancel = vi.fn();

function voice(name: string, lang = "en-US") {
  return { name, lang } as SpeechSynthesisVoice;
}

beforeEach(() => {
  spoken.length = 0;
  cancel.mockReset();
  vi.stubGlobal(
    "SpeechSynthesisUtterance",
    class {
      pitch = 1;
      rate = 1;
      lang = "";
      voice: unknown = null;
      constructor(public text: string) {}
    },
  );
  Object.defineProperty(window, "speechSynthesis", {
    configurable: true,
    value: {
      speak: (u: SpeechSynthesisUtterance) => spoken.push(u),
      cancel,
      getVoices: () => [voice("A"), voice("B"), voice("C", "fr-FR")],
    },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(window, "speechSynthesis");
  window.localStorage.clear();
});

describe("cleanForSpeech", () => {
  it("strips sound effects and lowercases shouting", () => {
    expect(cleanForSpeech("*jingles* This is AMAZING, I say!")).toBe(
      "This is amazing, I say!",
    );
  });
});

describe("pickVoice", () => {
  it("gives characters different English voices and skips other languages", () => {
    const voices = [voice("A"), voice("C", "fr-FR"), voice("B")];
    expect(pickVoice(voices, "bolt")?.name).toBe("A");
    expect(pickVoice(voices, "holly")?.name).toBe("B");
    expect(pickVoice(voices, "jinx")?.name).toBe("A");
  });
  it("returns undefined without English voices", () => {
    expect(pickVoice([voice("C", "fr-FR")], "bolt")).toBeUndefined();
  });
});

describe("speak", () => {
  it("queues lines in order with each character's pitch and rate", () => {
    speak("bolt", "First");
    speak("jinx", "Second");
    expect(spoken.map((u) => (u as unknown as { text: string }).text)).toEqual([
      "First",
      "Second",
    ]);
    expect(spoken[0]?.pitch).toBe(0.85);
    expect(spoken[1]?.pitch).toBe(1.6);
  });
  it("skips lines that are only sound effects", () => {
    speak("bolt", "*clank*");
    expect(spoken).toHaveLength(0);
  });
  it("never throws when speak fails", () => {
    window.speechSynthesis.speak = () => {
      throw new Error("no voice");
    };
    expect(() => speak("bolt", "Hi")).not.toThrow();
  });
  it("is a no-op without speechSynthesis", () => {
    Reflect.deleteProperty(window, "speechSynthesis");
    expect(() => speak("bolt", "Hi")).not.toThrow();
    expect(() => cancelSpeech()).not.toThrow();
  });
  it("cancels the queue", () => {
    cancelSpeech();
    expect(cancel).toHaveBeenCalledTimes(1);
  });
});

describe("preference", () => {
  it("is off by default and remembered", () => {
    expect(isReadAloudOn()).toBe(false);
    setReadAloudOn(true);
    expect(isReadAloudOn()).toBe(true);
  });
});
