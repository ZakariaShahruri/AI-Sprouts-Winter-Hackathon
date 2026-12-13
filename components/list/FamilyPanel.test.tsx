import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FamilyPanel } from "@/components/list/FamilyPanel";
import type { SavedGift } from "@/lib/schemas";

const mk = (name: string, id: string, price: number) =>
  ({
    id: `${name}::${id}`,
    recipientName: name,
    savedAt: "2026-12-01T00:00:00.000Z",
    gift: {
      id,
      name: `Gift ${id}`,
      description: "d",
      estimatedPrice: price,
      category: "wild",
      whyItFits: "w",
    },
  }) as SavedGift;
const items = [mk("Ann", "a1", 20), mk("Bo", "b1", 30)];

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("FamilyPanel", () => {
  it("shows Santa's split", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          fallback: false,
          allocations: [
            {
              recipientName: "Ann",
              giftId: "a1",
              allocation: 20,
              reason: "Cozy",
            },
            {
              recipientName: "Bo",
              giftId: "b1",
              allocation: 30,
              reason: "Fun",
            },
          ],
        }),
      }),
    );
    render(<FamilyPanel items={items} onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: /ask santa/i }));
    await waitFor(() => expect(screen.getByText("Cozy")).toBeTruthy());
    expect(screen.getByText("Gift b1")).toBeTruthy();
  });

  it("shows an error when the request fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("x")));
    render(<FamilyPanel items={items} onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: /ask santa/i }));
    await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
  });
});
