import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useLiveGallery } from "@/hooks/useLiveGallery";
import { initialWorkshopState } from "@/lib/workshop-machine";

const debating = { ...initialWorkshopState, phase: "debating" as const };

describe("useLiveGallery", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("feeds phone cheers and heckles into the debate", async () => {
    const poll = {
      items: [
        { kind: "cheer", elf: "bolt" },
        { kind: "heckle", text: "Order!" },
      ],
      next: 2,
    };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, json: async () => poll }),
    );
    const cheer = vi.fn();
    const heckle = vi.fn().mockReturnValue(true);
    const { result } = renderHook(() =>
      useLiveGallery({ enabled: true, state: debating, heckle, cheer }),
    );
    expect(result.current).toMatch(/\/gallery\/[a-z0-9]{6}$/);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });
    expect(cheer).toHaveBeenCalledWith("bolt");
    expect(heckle).toHaveBeenCalledWith("Order!");
  });

  it("stays quiet when disabled and survives fetch errors", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("down"));
    vi.stubGlobal("fetch", fetchMock);
    const args = { state: debating, heckle: vi.fn(), cheer: vi.fn() };
    const off = renderHook(() => useLiveGallery({ enabled: false, ...args }));
    expect(off.result.current).toBeUndefined();
    renderHook(() => useLiveGallery({ enabled: true, ...args }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(4100);
    });
    expect(fetchMock).toHaveBeenCalled();
    expect(args.cheer).not.toHaveBeenCalled();
  });
});
