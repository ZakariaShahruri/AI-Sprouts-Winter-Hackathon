import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useTypewriter } from "@/components/debate/useTypewriter";
import { READING_PACE } from "@/lib/pacing";

type Props = { text: string; id: number; animate: boolean };

function renderTypewriter(initial: Props) {
  return renderHook(
    ({ text, id, animate }: Props) =>
      useTypewriter(text, id, animate, READING_PACE),
    { initialProps: initial },
  );
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

const LINE = "a".repeat(90);

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: false }) as MediaQueryList),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useTypewriter", () => {
  it("types at reading pace, even when the text is all there", () => {
    const { result } = renderTypewriter({ text: LINE, id: 1, animate: true });
    expect(result.current).toBe("");
    advance(1000);
    expect(result.current.length).toBe(18);
    advance(4000);
    expect(result.current).toBe(LINE);
  });

  it("never shows more than has arrived", () => {
    const { result, rerender } = renderTypewriter({
      text: "Hello",
      id: 1,
      animate: true,
    });
    advance(5000);
    expect(result.current).toBe("Hello");
    rerender({ text: `Hello${LINE}`, id: 1, animate: true });
    advance(1000);
    expect(result.current.length).toBeLessThanOrEqual(5 + 19);
    expect(result.current.length).toBeGreaterThan(5);
  });

  it("starts over for a new turn", () => {
    const { result, rerender } = renderTypewriter({
      text: LINE,
      id: 1,
      animate: true,
    });
    advance(1000);
    rerender({ text: LINE, id: 2, animate: true });
    expect(result.current).toBe("");
  });

  it("shows everything when not animating", () => {
    const { result, rerender } = renderTypewriter({
      text: LINE,
      id: 1,
      animate: true,
    });
    advance(1000);
    rerender({ text: LINE, id: 1, animate: false });
    expect(result.current).toBe(LINE);
  });

  it("shows everything with reduced motion", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true }) as MediaQueryList),
    );
    const { result } = renderTypewriter({ text: LINE, id: 1, animate: true });
    expect(result.current).toBe(LINE);
  });
});
