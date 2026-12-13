import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { copy } from "@/lib/copy";
import { waltFixture } from "@/lib/fixtures/walt";

import { exhibitLabel } from "./exhibit";
import { IdeaCards } from "./IdeaCards";
import { IdeaCardsSkeleton } from "./IdeaCardsSkeleton";

const { ideas } = waltFixture;

describe("IdeaCards", () => {
  it("enters each gift as a lettered exhibit, in order", () => {
    const { container } = render(<IdeaCards gifts={ideas} />);
    expect(screen.getAllByRole("article")).toHaveLength(ideas.length);
    const exhibits = [...container.querySelectorAll("[data-exhibit]")];
    expect(exhibits.map((node) => node.textContent)).toEqual(
      ideas.map((_, index) => exhibitLabel(index)),
    );
    expect(exhibits[0]).toHaveTextContent("Exhibit A");
  });

  it("hands each card its champions", () => {
    const first = ideas[0]!;
    const { container } = render(
      <IdeaCards gifts={ideas} championsByGift={{ [first.id]: ["holly"] }} />,
    );
    const card = container.querySelector(`[data-gift="${first.id}"]`);
    expect(card?.querySelector('[data-champion="holly"]')).not.toBeNull();
    expect(container.querySelectorAll("[data-champion]")).toHaveLength(1);
  });

  it("says so when there are no gifts", () => {
    render(<IdeaCards gifts={[]} />);
    expect(screen.getByText(copy.ideas.empty)).toBeVisible();
  });
});

describe("IdeaCardsSkeleton", () => {
  it("announces loading and draws blank cards", () => {
    const { container } = render(<IdeaCardsSkeleton count={3} />);
    expect(screen.getByRole("status")).toHaveTextContent(copy.loading.ideas);
    expect(container.querySelectorAll("[data-skeleton]")).toHaveLength(3);
    expect(screen.queryAllByRole("article")).toHaveLength(0);
  });
});
