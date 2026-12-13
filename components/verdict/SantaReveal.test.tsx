import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SantaReveal } from "@/components/verdict/SantaReveal";
import { waltFixture } from "@/lib/fixtures/walt";
import type { Verdict } from "@/lib/schemas";
import { revealDurationMs, revealPlan } from "@/components/verdict/revealSteps";
import { setReadAloudOn } from "@/lib/voices";

const { verdict, ideas, recipient } = waltFixture;
const pick = ideas.find((gift) => gift.id === verdict.pickGiftId)!;
const PLAN = revealPlan(verdict, pick.name);
const REVEAL_DURATION_MS = revealDurationMs(PLAN);

const voiceGate = vi.hoisted(() => ({ busy: false, release: () => {} }));

vi.mock("@/lib/voices", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/voices")>();
  return {
    ...real,
    whenSpeechIdle: (signal?: AbortSignal) =>
      voiceGate.busy
        ? new Promise<void>((resolve) => {
            voiceGate.release = () => resolve();
            signal?.addEventListener("abort", () => resolve(), { once: true });
          })
        : real.whenSpeechIdle(signal),
  };
});

function stubReducedMotion(reduce: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: reduce }) as MediaQueryList),
  );
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

/** Renders the reveal and lets it run to the end. */
function renderReveal(overrides: Partial<Verdict> = {}, onDone?: () => void) {
  const view = render(
    <SantaReveal
      verdict={{ ...verdict, ...overrides }}
      pick={pick}
      recipient={recipient}
      onDone={onDone}
    />,
  );
  advance(REVEAL_DURATION_MS);
  return view;
}

beforeEach(() => {
  vi.useFakeTimers();
  stubReducedMotion(false);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("SantaReveal", () => {
  it("heads the judgment with the recipient and Santa's opening", () => {
    renderReveal();
    expect(
      screen.getByRole("heading", { name: "In the matter of Grandpa Walt" }),
    ).toBeVisible();
    expect(screen.getByText("Order in the workshop!")).toBeVisible();
  });

  it("rules on all three counsel, numbered I to III", () => {
    const { container } = renderReveal();
    const rulings = [...container.querySelectorAll("[data-ruling]")];
    expect(rulings.map((node) => node.getAttribute("data-ruling"))).toEqual([
      "bolt",
      "holly",
      "jinx",
    ]);
    expect(rulings[0]).toHaveTextContent(
      `I.As to Bolt. ${verdict.rulings.bolt}`,
    );
    expect(rulings[1]).toHaveTextContent(
      `II.As to Holly. ${verdict.rulings.holly}`,
    );
    expect(rulings[2]).toHaveTextContent(
      `III.As to Jinx. ${verdict.rulings.jinx}`,
    );
  });

  it("orders the picked gift at full size with the reason", () => {
    const { container } = renderReveal();
    expect(
      screen.getByText("It is therefore ordered that the gift be"),
    ).toBeVisible();
    expect(container.querySelector("[data-pick]")).toHaveTextContent(pick.name);
    expect(screen.getByText(verdict.reason)).toBeVisible();
  });

  it("puts the poem on the tag, by order of Santa", () => {
    const { container } = renderReveal();
    const tag = container.querySelector("[data-gift-tag]") as HTMLElement;
    expect(tag).toHaveTextContent("To Grandpa Walt");
    for (const line of verdict.tagPoem) {
      expect(within(tag).getByText(line)).toBeVisible();
    }
    expect(tag).toHaveTextContent("By order of Santa");
  });

  it("lists every particular of the award", () => {
    renderReveal();
    const card = screen.getByRole("region", {
      name: "Particulars of the award",
    });
    for (const [label, value] of [
      ["Price range", verdict.card.priceRange],
      ["Where to find it", verdict.card.whereToFind],
      ["Wrapping tip", verdict.card.wrappingTip],
      ["Pairs well with", verdict.card.pairsWellWith],
    ]) {
      expect(within(card).getByText(label!)).toBeVisible();
      expect(within(card).getByText(value!)).toBeVisible();
    }
  });

  it("shows the crowd note when there is one", () => {
    const { container } = renderReveal();
    expect(container.querySelector("[data-crowd-note]")).toHaveTextContent(
      `The court notes: ${verdict.crowdNote}`,
    );
  });

  it("leaves the crowd note out when there isn't one", () => {
    const { container } = renderReveal({ crowdNote: undefined });
    expect(container.querySelector("[data-crowd-note]")).toBeNull();
    expect(screen.queryByText("The court notes:")).toBeNull();
  });

  it("signs and seals the judgment", () => {
    renderReveal();
    expect(screen.getByText("S. Claus")).toBeVisible();
    expect(screen.getByText("SC")).toHaveClass("seal");
  });

  it("calls onDone once, even when its identity changes", () => {
    const onDone = vi.fn();
    const { rerender } = renderReveal({}, onDone);
    rerender(
      <SantaReveal
        verdict={verdict}
        pick={pick}
        recipient={recipient}
        onDone={() => onDone()}
      />,
    );
    advance(REVEAL_DURATION_MS);
    expect(onDone).toHaveBeenCalledOnce();
  });
});

describe("SantaReveal sequence", () => {
  function start(onDone = vi.fn()) {
    const view = render(
      <SantaReveal
        verdict={verdict}
        pick={pick}
        recipient={recipient}
        onDone={onDone}
      />,
    );
    const pickName = () =>
      view.container.querySelector("[data-pick]") as HTMLElement;
    const ordered = () =>
      screen.getByText("It is therefore ordered that the gift be");
    const rulingsOnShow = () =>
      view.container.querySelectorAll('[data-ruling][data-shown="true"]')
        .length;
    const tag = () =>
      view.container.querySelector("[data-gift-tag]") as HTMLElement;
    return { ...view, onDone, pickName, ordered, rulingsOnShow, tag };
  }

  it("strikes the gavel, then reveals each beat on time", () => {
    const { onDone, pickName, ordered, rulingsOnShow, tag } = start();

    expect(screen.getByRole("img", { name: "Santa, pondering" })).toBeVisible();
    expect(ordered()).not.toBeVisible();
    expect(pickName()).not.toBeVisible();
    expect(rulingsOnShow()).toBe(0);
    expect(tag()).not.toBeVisible();

    const gaps = PLAN.map((beat) => beat.afterMs);
    advance(gaps[0]!);
    expect(screen.getByRole("img", { name: "Santa, delighted" })).toBeVisible();
    expect(ordered()).not.toBeVisible();

    advance(gaps[1]!);
    expect(ordered()).toBeVisible();
    expect(pickName()).not.toBeVisible();

    advance(gaps[2]!);
    expect(pickName()).toBeVisible();
    expect(rulingsOnShow()).toBe(0);

    advance(gaps[3]! - 1);
    expect(rulingsOnShow()).toBe(0);
    advance(1);
    expect(rulingsOnShow()).toBe(1);
    advance(gaps[4]!);
    expect(rulingsOnShow()).toBe(2);
    advance(gaps[5]!);
    expect(rulingsOnShow()).toBe(3);
    expect(tag()).not.toBeVisible();

    advance(gaps[6]!);
    expect(tag()).toBeVisible();
    expect(onDone).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "Skip to the verdict" }),
    ).toBeVisible();

    advance(gaps[7]!);
    expect(onDone).toHaveBeenCalledOnce();
    expect(
      screen.queryByRole("button", { name: "Skip to the verdict" }),
    ).toBeNull();
  });

  it("skips straight to the end state and calls onDone once", () => {
    const { onDone, pickName, rulingsOnShow, tag } = start();
    advance(1000);
    fireEvent.click(
      screen.getByRole("button", { name: "Skip to the verdict" }),
    );
    expect(pickName()).toBeVisible();
    expect(rulingsOnShow()).toBe(3);
    expect(tag()).toBeVisible();
    expect(onDone).toHaveBeenCalledOnce();
    expect(
      screen.getByRole("heading", { name: "In the matter of Grandpa Walt" }),
    ).toHaveFocus();

    advance(REVEAL_DURATION_MS);
    expect(onDone).toHaveBeenCalledOnce();
  });

  it("shows the end state at once with reduced motion", () => {
    stubReducedMotion(true);
    const { onDone, pickName, rulingsOnShow, tag } = start();
    advance(0);
    expect(pickName()).toBeVisible();
    expect(rulingsOnShow()).toBe(3);
    expect(tag()).toBeVisible();
    expect(onDone).toHaveBeenCalledOnce();
    expect(
      screen.queryByRole("button", { name: "Skip to the verdict" }),
    ).toBeNull();
  });

  it("shows the end state at once when matchMedia is missing", () => {
    vi.stubGlobal("matchMedia", undefined);
    const { onDone, pickName } = start();
    advance(0);
    expect(pickName()).toBeVisible();
    expect(onDone).toHaveBeenCalledOnce();
  });

  it("holds on the reason until the voice is done", async () => {
    setReadAloudOn(true);
    voiceGate.busy = true;
    try {
      const { rulingsOnShow, pickName } = start();
      const gaps = PLAN.map((beat) => beat.afterMs);
      advance(gaps[0]! + gaps[1]! + gaps[2]! + gaps[3]!);
      expect(pickName()).toBeVisible();
      advance(gaps[4]! + 2000);
      expect(rulingsOnShow()).toBe(0);

      voiceGate.release();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(300);
      });
      expect(rulingsOnShow()).toBe(1);
    } finally {
      voiceGate.busy = false;
      window.localStorage.clear();
    }
  });
});

describe("SantaReveal reason callback", () => {
  function startWith(onReason: () => void, onDone: () => void) {
    render(
      <SantaReveal
        verdict={verdict}
        pick={pick}
        recipient={recipient}
        onReason={onReason}
        onDone={onDone}
      />,
    );
  }

  it("fires when the gift and reason appear, before the reveal ends", () => {
    const onReason = vi.fn();
    const onDone = vi.fn();
    startWith(onReason, onDone);
    expect(onReason).not.toHaveBeenCalled();
    advance(PLAN[0]!.afterMs + PLAN[1]!.afterMs + PLAN[2]!.afterMs);
    expect(onReason).toHaveBeenCalledOnce();
    expect(onDone).not.toHaveBeenCalled();
    advance(REVEAL_DURATION_MS);
    expect(onReason).toHaveBeenCalledOnce();
    expect(onDone).toHaveBeenCalledOnce();
  });

  it("fires once when skipped early", () => {
    const onReason = vi.fn();
    startWith(onReason, vi.fn());
    fireEvent.click(document.querySelector("[data-skip-reveal]")!);
    advance(REVEAL_DURATION_MS);
    expect(onReason).toHaveBeenCalledOnce();
  });

  it("fires once under reduced motion", () => {
    stubReducedMotion(true);
    const onReason = vi.fn();
    startWith(onReason, vi.fn());
    advance(10);
    expect(onReason).toHaveBeenCalledOnce();
  });
});
