import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { expectDirectionSections } from "../_shared/expect-direction-sections";
import PapercraftDirection from "./page";

vi.mock("./fonts", () => ({
  paperDisplay: { variable: "pc-display" },
  paperBody: { variable: "pc-body" },
}));

describe("Papercraft direction", () => {
  it("renders the pitch, tokens, debate, verdict and intake", () => {
    const { container } = render(<PapercraftDirection />);
    expectDirectionSections(container);
  });

  it("draws a puppet for each elf and for Santa", () => {
    render(<PapercraftDirection />);
    for (const name of ["Bolt", "Holly", "Jinx", "Santa"]) {
      expect(
        screen.getByRole("img", { name: `${name}, paper puppet` }),
      ).toBeInTheDocument();
    }
  });

  it("gives every scrap a torn edge", () => {
    const { container } = render(<PapercraftDirection />);
    const scraps = container.querySelectorAll<HTMLElement>("[data-elf] > div");
    expect(scraps).toHaveLength(4);
    for (const scrap of scraps) {
      expect(scrap.style.clipPath).toMatch(/^polygon/);
    }
  });
});
