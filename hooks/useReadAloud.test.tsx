import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useReadAloud } from "@/hooks/useReadAloud";
import type { TranscriptEntry } from "@/lib/schemas";

const speak = vi.fn();
const cancelSpeech = vi.fn();
vi.mock("@/lib/voices", () => ({
  speak: (...args: unknown[]) => speak(...args),
  cancelSpeech: () => cancelSpeech(),
}));

function elf(elfId: "bolt" | "holly", text: string) {
  return { kind: "elf", elf: elfId, text } as unknown as TranscriptEntry;
}

beforeEach(() => {
  speak.mockReset();
  cancelSpeech.mockReset();
});

describe("useReadAloud", () => {
  it("speaks new elf turns in order, once", () => {
    const { rerender } = renderHook((p) => useReadAloud(p), {
      initialProps: { enabled: true, transcript: [] as TranscriptEntry[] },
    });
    const one = [elf("bolt", "one")];
    rerender({ enabled: true, transcript: one });
    rerender({ enabled: true, transcript: [...one, elf("holly", "two")] });
    expect(speak.mock.calls).toEqual([
      ["bolt", "one"],
      ["holly", "two"],
    ]);
  });

  it("does nothing while off, and skips lines said before it was on", () => {
    const old = [elf("bolt", "old")];
    const { rerender } = renderHook((p) => useReadAloud(p), {
      initialProps: { enabled: false, transcript: old },
    });
    rerender({ enabled: true, transcript: old });
    expect(speak).not.toHaveBeenCalled();
  });

  it("cancels when switched off and when the transcript resets", () => {
    const t = [elf("bolt", "one")];
    const { rerender } = renderHook((p) => useReadAloud(p), {
      initialProps: { enabled: true, transcript: [] as TranscriptEntry[] },
    });
    rerender({ enabled: true, transcript: t });
    rerender({ enabled: true, transcript: [] });
    expect(cancelSpeech).toHaveBeenCalledTimes(1);
    rerender({ enabled: false, transcript: [] });
    expect(cancelSpeech).toHaveBeenCalledTimes(2);
  });

  it("speaks Santa's reason once when it appears", () => {
    const { rerender } = renderHook((p) => useReadAloud(p), {
      initialProps: {
        enabled: true,
        transcript: [] as TranscriptEntry[],
        verdictReason: undefined as string | undefined,
      },
    });
    rerender({ enabled: true, transcript: [], verdictReason: "Because." });
    rerender({ enabled: true, transcript: [], verdictReason: "Because." });
    expect(speak.mock.calls).toEqual([["santa", "Because."]]);
  });
});
