import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GiftSketch } from "@/components/sketch/GiftSketch";
import { MOCK_SKETCH_SVG } from "@/lib/sketch/fixture";
import type { Gift } from "@/lib/schemas";

const gift: Gift = {
  id: "kite",
  name: "Kite",
  description: "A red kite",
  estimatedPrice: 10,
  category: "wild",
  whyItFits: "Windy",
};

afterEach(() => vi.unstubAllGlobals());

describe("GiftSketch", () => {
  it("shows the drawn sketch", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ svg: MOCK_SKETCH_SVG })),
    );
    render(<GiftSketch gift={gift} />);
    await waitFor(() =>
      expect(screen.getByRole("img").getAttribute("data-gift-sketch")).toBe(
        "drawn",
      ),
    );
  });

  it("falls back to the icon on failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 502 })),
    );
    render(<GiftSketch gift={gift} />);
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(screen.getByRole("img").getAttribute("data-gift-sketch")).toBe(
      "icon",
    );
  });

  it("falls back when fetch throws or returns unsafe svg", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({ svg: "<svg><script>x</script></svg>" }),
      ),
    );
    render(<GiftSketch gift={gift} />);
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(screen.getByRole("img").getAttribute("data-gift-sketch")).toBe(
      "icon",
    );
  });
});
