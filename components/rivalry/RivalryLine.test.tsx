import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { RivalryLine } from "@/components/rivalry/RivalryLine";
import { RIVALRY_KEY } from "@/lib/rivalry";

describe("RivalryLine", () => {
  beforeEach(() => localStorage.clear());

  it("is hidden at zero", () => {
    const { container } = render(<RivalryLine />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the counts", () => {
    localStorage.setItem(
      RIVALRY_KEY,
      JSON.stringify({ bolt: 3, holly: 5, jinx: 1 }),
    );
    render(<RivalryLine />);
    expect(screen.getByTestId("rivalry-line").textContent).toBe(
      "Wins this season: Bolt 3 · Holly 5 · Jinx 1",
    );
  });
});
