import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SantaReveal } from "@/components/verdict/SantaReveal";
import { waltFixture } from "@/lib/fixtures/walt";
import type { Verdict } from "@/lib/schemas";

const { verdict, ideas, recipient } = waltFixture;
const pick = ideas.find((gift) => gift.id === verdict.pickGiftId)!;

function renderReveal(overrides: Partial<Verdict> = {}, onDone?: () => void) {
  return render(
    <SantaReveal
      verdict={{ ...verdict, ...overrides }}
      pick={pick}
      recipient={recipient}
      onDone={onDone}
    />,
  );
}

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

  it("calls onDone once, as there is no reveal animation yet", () => {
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
    expect(onDone).toHaveBeenCalledOnce();
  });
});
