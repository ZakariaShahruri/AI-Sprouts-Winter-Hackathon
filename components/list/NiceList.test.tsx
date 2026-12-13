import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { NiceList } from "@/components/list/NiceList";
import type { SavedGift } from "@/lib/schemas";

const item = (id: string, who: string, name: string): SavedGift =>
  ({
    id,
    recipientName: who,
    savedAt: "2026-12-14T00:00:00.000Z",
    gift: {
      id: "g",
      name,
      description: "d",
      estimatedPrice: 30,
      category: "useful",
      whyItFits: "w",
    },
  }) as SavedGift;

describe("NiceList", () => {
  it("shows the empty state", () => {
    render(<NiceList items={[]} onRemove={() => {}} />);
    expect(screen.getByText(/Nobody on the Nice List/)).toBeTruthy();
  });

  it("groups by recipient and removes", () => {
    const onRemove = vi.fn();
    render(
      <NiceList
        items={[item("1", "Walt", "Kite"), item("2", "Maya", "Lamp")]}
        onRemove={onRemove}
      />,
    );
    expect(screen.getByText("Walt")).toBeTruthy();
    expect(screen.getAllByText(/\$30/)).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: /Remove Lamp/ }));
    expect(onRemove).toHaveBeenCalledWith("2");
  });
});
