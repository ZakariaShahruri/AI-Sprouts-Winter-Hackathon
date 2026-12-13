import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DebateStage } from "@/components/debate/DebateStage";
import {
  isTurnSkipped,
  resetTurnSkip,
  waitForReading,
} from "@/components/debate/readingWait";
import { waltFixture } from "@/lib/fixtures/walt";
import type { DebateStageProps } from "@/lib/props";

const { ideas, transcript, recipient } = waltFixture;

const MOODS: DebateStageProps["moods"] = {
  bolt: "unimpressed",
  holly: "triumphant",
  jinx: "explosive",
};

function renderStage(props: Partial<DebateStageProps> = {}) {
  return render(
    <DebateStage
      gifts={ideas}
      transcript={transcript}
      moods={MOODS}
      recipient={recipient}
      {...props}
    />,
  );
}

function record(): HTMLElement {
  return screen.getByRole("region", { name: "Official record" });
}

describe("DebateStage", () => {
  it("names the judge and the case in the court bar", () => {
    renderStage();
    expect(screen.getByText("The Hon. S. Claus, presiding")).toBeVisible();
    expect(screen.getByText(/In re Grandpa Walt, budget/)).toHaveTextContent(
      "$40",
    );
  });

  it("enters each turn in order with the speaker and mood", () => {
    const { container } = renderStage();
    const speakers = [
      ...container.querySelectorAll('[data-entry="elf"] [data-speaker]'),
    ].map((node) => node.textContent);
    expect(speakers).toEqual([
      "Bolt (calculating)",
      "Holly (swooning)",
      "Jinx (gleeful)",
      "Bolt (unimpressed)",
      "Jinx (explosive)",
      "Holly (triumphant)",
    ]);
  });

  it("enters a heckle as a line from the gallery", () => {
    const { container } = renderStage();
    const heckle = container.querySelector('[data-entry="heckle"]');
    expect(heckle).toHaveTextContent("[From the gallery]");
    expect(heckle).toHaveTextContent("Walt NEEDS more puns!");
  });

  it("names the gift each elf is backing", () => {
    renderStage({ transcript: transcript.slice(0, 1) });
    expect(
      screen.getByText("Backing: Lap Desk for Crosswords"),
    ).toBeInTheDocument();
  });

  it("shows the cheer counts from the record on each bench", () => {
    const { container } = renderStage();
    const count = (elf: string) =>
      container.querySelector(`[data-cheers="${elf}"]`)?.textContent;
    expect([count("bolt"), count("holly"), count("jinx")]).toEqual([
      "1",
      "3",
      "5",
    ]);
  });

  it("prefers a live tally over the record", () => {
    const { container } = renderStage({
      tally: { bolt: 7, holly: 0, jinx: 2 },
    } as Partial<DebateStageProps>);
    expect(container.querySelector('[data-cheers="bolt"]')).toHaveTextContent(
      "7",
    );
  });

  it("shows the streaming text and typing indicator for the active elf", async () => {
    const { container } = renderStage({
      transcript: transcript.slice(0, 1),
      activeElf: "holly",
      streamingText: "It's not about the thing",
    });
    const active = container.querySelector("[data-active-turn]");
    await waitFor(() =>
      expect(active).toHaveTextContent("It's not about the thing"),
    );
    expect(within(active as HTMLElement).getByRole("status")).toHaveTextContent(
      "Holly is dabbing her eyes",
    );
    expect(container.querySelector('[data-elf="holly"]')).toHaveAttribute(
      "data-speaking",
      "true",
    );
  });

  it("keeps the elf speaking until the typed text catches up", () => {
    const long = "A very long and winding argument ".repeat(40);
    const entry = transcript.findLast((item) => item.kind === "elf");
    if (entry?.kind !== "elf") throw new Error("fixture");
    const { container } = renderStage({
      transcript: [...transcript.slice(0, -1), { ...entry, text: long }],
    });
    // The stream is over, but the debate is in its reading wait, so the
    // typewriter is still working through the line.
    const controller = new AbortController();
    act(() => {
      void waitForReading(60_000, controller.signal);
    });
    const speaking = container.querySelector("[data-speaking]");
    expect(speaking).toHaveAttribute("data-elf", entry.elf);
    controller.abort();
  });

  it("keeps streaming text out of the live region", async () => {
    const { container } = renderStage({
      transcript: transcript.slice(0, 1),
      activeElf: "holly",
      streamingText: "Chunk by chunk",
    });
    const live = container.querySelector('[aria-live="polite"]');
    expect(live).not.toBeNull();
    await waitFor(() => expect(record()).toHaveTextContent("Chunk by chunk"));
    expect(live).not.toHaveTextContent("Chunk by chunk");
  });

  it("shows retry on a failed turn and fires onRetryTurn", async () => {
    const onRetryTurn = vi.fn();
    renderStage({
      transcript: transcript.slice(0, 4),
      activeElf: "bolt",
      streamingText: "Noted, gallery.",
      onRetryTurn,
    });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Bolt dropped his clipboard",
    );
    expect(screen.queryByRole("status")).toBeNull();
    await userEvent.click(
      screen.getByRole("button", { name: "Try that turn again" }),
    );
    expect(onRetryTurn).toHaveBeenCalledOnce();
  });

  it("has no retry while a turn is streaming", () => {
    renderStage({ activeElf: "jinx", streamingText: "BORING" });
    expect(
      screen.queryByRole("button", { name: "Try that turn again" }),
    ).toBeNull();
  });

  it("keeps the latest entry in view", () => {
    renderStage();
    const box = record();
    expect(box.scrollTop).toBe(box.scrollHeight);
  });

  it("shows the controls only when given handlers", async () => {
    const onCheer = vi.fn();
    const onHeckle = vi.fn();
    const { rerender } = renderStage();
    expect(screen.queryByRole("group", { name: "Applaud counsel" })).toBeNull();
    expect(screen.queryByLabelText("Address the court")).toBeNull();

    rerender(
      <DebateStage
        gifts={ideas}
        transcript={transcript}
        moods={MOODS}
        onCheer={onCheer}
        onHeckle={onHeckle}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /Applaud Jinx/ }));
    expect(onCheer).toHaveBeenCalledWith("jinx");
    await userEvent.type(screen.getByLabelText("Address the court"), "Order!");
    await userEvent.click(
      screen.getByRole("button", { name: "Enter into the record" }),
    );
    expect(onHeckle).toHaveBeenCalledWith("Order!");
  });

  it("types the active turn out rather than showing it at once", () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: false }) as MediaQueryList),
    );
    try {
      const { container } = renderStage({
        transcript: [],
        activeElf: "bolt",
        streamingText: "Noted, gallery.",
      });
      const active = container.querySelector("[data-active-turn]");
      expect(active).not.toHaveTextContent("Noted, gallery.");
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(active).toHaveTextContent("Noted, gallery.");
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });

  it("offers Next only while an elf has the floor, and ends the wait", async () => {
    const { container } = renderStage();
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
    // The slot keeps its height when empty.
    expect(container.querySelector("[data-next-slot]")).not.toBeNull();

    const controller = new AbortController();
    let done = false;
    act(() => {
      void waitForReading(60_000, controller.signal).then(() => {
        done = true;
      });
    });
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => expect(done).toBe(true));
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
    act(() => resetTurnSkip());
  });

  it("shows Next while an elf is streaming", () => {
    renderStage({ transcript: [], activeElf: "holly", streamingText: "Hm" });
    expect(screen.getByRole("button", { name: "Next" })).toBeVisible();
  });

  it("hides Next on a failed turn", () => {
    renderStage({
      transcript: [],
      activeElf: "holly",
      streamingText: "Hm",
      onRetryTurn: () => {},
    });
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
  });

  it("Next mid-typing shows everything that has arrived at once", () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: false }) as MediaQueryList),
    );
    try {
      const { container, rerender } = renderStage({
        transcript: [],
        activeElf: "bolt",
        streamingText: "Noted, gallery.",
      });
      const active = () => container.querySelector("[data-active-turn]");
      expect(active()).not.toHaveTextContent("Noted, gallery.");
      act(() => {
        fireEvent.click(screen.getByRole("button", { name: "Next" }));
      });
      expect(active()).toHaveTextContent("Noted, gallery.");
      // Text still streaming in appears at once too.
      rerender(
        <DebateStage
          gifts={ideas}
          transcript={[]}
          moods={MOODS}
          activeElf="bolt"
          streamingText="Noted, gallery. Overruled."
        />,
      );
      expect(active()).toHaveTextContent("Noted, gallery. Overruled.");
    } finally {
      act(() => resetTurnSkip());
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });

  it("the right arrow does what Next does, but not while typing", () => {
    render(
      <DebateStage
        gifts={ideas}
        transcript={[]}
        moods={MOODS}
        activeElf="jinx"
        streamingText="Boom"
        onHeckle={() => {}}
      />,
    );
    const box = screen.getByLabelText("Address the court");
    fireEvent.keyDown(box, { key: "ArrowRight" });
    expect(isTurnSkipped()).toBe(false);
    fireEvent.keyDown(document.body, { key: "ArrowRight", metaKey: true });
    expect(isTurnSkipped()).toBe(false);
    act(() => {
      fireEvent.keyDown(document.body, { key: "ArrowRight" });
    });
    expect(isTurnSkipped()).toBe(true);
    act(() => resetTurnSkip());
  });

  it("names the speaker's title under the stage while they have the floor", () => {
    const { container } = renderStage({
      transcript: [],
      activeElf: "bolt",
      streamingText: "Hm",
    });
    const line = container.querySelector("[data-speaker-title]");
    expect(line).toHaveTextContent("BOLT, Counsel for the Useful");
    // The screen-reader titles stay on every bench.
    expect(screen.getByText("Counsel for the Heartfelt")).toHaveClass(
      "sr-only",
    );
  });

  it("leaves the title line empty when nobody has the floor", () => {
    const { container } = renderStage();
    expect(
      container.querySelector("[data-speaker-title]"),
    ).toBeEmptyDOMElement();
  });
});
