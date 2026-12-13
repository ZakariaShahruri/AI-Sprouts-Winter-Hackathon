import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { waltFixture } from "@/lib/fixtures/walt";

import StageLabPage from "./page";
import { moodsFrom } from "./StageLab";

function state(container: HTMLElement, id: string): HTMLElement {
  const element = container.querySelector<HTMLElement>(`[data-state="${id}"]`);
  expect(element, `missing state "${id}"`).not.toBeNull();
  return element as HTMLElement;
}

describe("Stage lab", () => {
  it("shows every state", () => {
    const { container } = render(<StageLabPage />);
    expect(screen.getByRole("heading", { level: 1 })).toBeVisible();
    for (const id of [
      "mid-stream",
      "failed",
      "finished",
      "verdict",
      "verdict-no-note",
      "deliberation",
      "reveal",
    ]) {
      state(container, id);
    }
  });

  it("has Holly typing mid-stream", () => {
    const { container } = render(<StageLabPage />);
    const mid = state(container, "mid-stream");
    expect(within(mid).getByRole("status")).toHaveTextContent("Holly");
  });

  it("retries the failed turn", async () => {
    const { container } = render(<StageLabPage />);
    const failed = state(container, "failed");
    await userEvent.click(
      within(failed).getByRole("button", { name: "Try that turn again" }),
    );
    expect(within(failed).queryByRole("alert")).toBeNull();
    expect(within(failed).getByRole("status")).toHaveTextContent("Bolt");
  });

  it("enters a heckle and counts a cheer on the finished debate", async () => {
    const { container } = render(<StageLabPage />);
    const finished = state(container, "finished");
    await userEvent.type(
      within(finished).getByLabelText("Address the court"),
      "Order in the court!{Enter}",
    );
    expect(within(finished).getByText("Order in the court!")).toBeVisible();
    await userEvent.click(
      within(finished).getByRole("button", { name: /Applaud Bolt/ }),
    );
    expect(finished.querySelector('[data-cheers="bolt"]')).toHaveTextContent(
      "2",
    );
  });

  it("shows the crowd note on one verdict only", () => {
    const { container } = render(<StageLabPage />);
    expect(
      state(container, "verdict").querySelector("[data-crowd-note]"),
    ).not.toBeNull();
    expect(
      state(container, "verdict-no-note").querySelector("[data-crowd-note]"),
    ).toBeNull();
  });

  it("replays the reveal, finishing it each time", async () => {
    // Reduced motion, so each run finishes at once.
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true }) as MediaQueryList),
    );
    const { container } = render(<StageLabPage />);
    const reveal = state(container, "reveal");
    expect(
      await within(reveal).findByText("Reveals finished: 1"),
    ).toBeVisible();
    await userEvent.click(
      within(reveal).getByRole("button", { name: "Replay reveal" }),
    );
    expect(
      await within(reveal).findByText("Reveals finished: 2"),
    ).toBeVisible();
    vi.unstubAllGlobals();
  });

  it("takes each elf's latest mood from the record", () => {
    expect(moodsFrom(waltFixture.transcript)).toEqual({
      bolt: "unimpressed",
      holly: "triumphant",
      jinx: "explosive",
    });
    expect(moodsFrom([])).toEqual({
      bolt: "neutral",
      holly: "neutral",
      jinx: "neutral",
    });
  });
});
