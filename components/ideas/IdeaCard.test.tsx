import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { petitionCopy } from "@/components/workshop/petitionCopy";
import { copy } from "@/lib/copy";
import { waltFixture } from "@/lib/fixtures/walt";
import type { Gift } from "@/lib/schemas";

import { IdeaCard } from "./IdeaCard";

const gift = waltFixture.ideas[0] as Gift;

describe("IdeaCard", () => {
  it("shows the name, description and an estimated price", () => {
    render(<IdeaCard gift={gift} />);
    const card = screen.getByRole("article", { name: gift.name });
    expect(card).toHaveTextContent(gift.description);
    expect(card).toHaveTextContent(`${copy.ideas.estimatedPrice}: $35`);
  });

  it.each(["useful", "meaningful", "wild"] as const)(
    "labels the %s category in words",
    (category) => {
      const { container } = render(<IdeaCard gift={{ ...gift, category }} />);
      const stamp = container.querySelector(`[data-category="${category}"]`);
      expect(stamp).toHaveTextContent(copy.ideas.categories[category]);
    },
  );

  it("shows a badge in ink for each champion, once each", () => {
    const { container } = render(
      <IdeaCard gift={gift} championedBy={["bolt", "jinx", "bolt"]} />,
    );
    expect(screen.getByText(petitionCopy.championedBy)).toBeVisible();
    const badges = [...container.querySelectorAll("[data-champion]")];
    expect(badges.map((badge) => badge.textContent)).toEqual(["Bolt", "Jinx"]);
    expect(badges[0]).toHaveClass("text-bolt-ink");
    expect(badges[1]).toHaveClass("text-jinx-ink");
  });

  it("leaves out the champions block when nobody backs it", () => {
    render(<IdeaCard gift={gift} />);
    expect(
      within(screen.getByRole("article")).queryByText(
        petitionCopy.championedBy,
      ),
    ).toBeNull();
  });
});
