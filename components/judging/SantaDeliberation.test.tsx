import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { deliberationLines } from "@/components/judging/deliberationCopy";
import {
  LINE_INTERVAL_MS,
  SantaDeliberation,
} from "@/components/judging/SantaDeliberation";
import { copy } from "@/lib/copy";

const stopDrumroll = vi.fn();
vi.mock("@/lib/sound", () => ({ playDrumroll: () => stopDrumroll }));

beforeEach(() => {
  vi.useFakeTimers();
  stopDrumroll.mockClear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("SantaDeliberation", () => {
  it("shows Santa pondering with the status line", () => {
    render(<SantaDeliberation />);
    expect(screen.getByRole("img", { name: "Santa, pondering" })).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent(copy.loading.santa);
  });

  it("rotates the court lines and wraps around", () => {
    const { container } = render(<SantaDeliberation />);
    const line = () =>
      container.querySelector("[data-deliberation-line]")?.textContent;
    expect(line()).toBe(deliberationLines[0]);
    act(() => {
      vi.advanceTimersByTime(LINE_INTERVAL_MS);
    });
    expect(line()).toBe(deliberationLines[1]);
    act(() => {
      vi.advanceTimersByTime(
        LINE_INTERVAL_MS * (deliberationLines.length - 1),
      );
    });
    expect(line()).toBe(deliberationLines[0]);
  });

  it("stops the drumroll when Santa is done deliberating", () => {
    const { unmount } = render(<SantaDeliberation />);
    expect(stopDrumroll).not.toHaveBeenCalled();
    unmount();
    expect(stopDrumroll).toHaveBeenCalledOnce();
  });
});
