import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CHEERS } from "../_shared/mock-content";
import { expectDirectionSections } from "../_shared/expect-direction-sections";
import DioramaDirection from "./page";

vi.mock("./fonts", () => ({
  toyDisplay: { variable: "dio-display" },
  toyBody: { variable: "dio-body" },
}));

describe("Diorama direction", () => {
  it("renders the pitch, tokens, debate, verdict and intake", () => {
    const { container } = render(<DioramaDirection />);
    expectDirectionSections(container);
  });

  it("keeps a readable page title behind the letter blocks", () => {
    render(<DioramaDirection />);
    expect(
      screen.getByRole("heading", { level: 1, name: "The Toy Box Court" }),
    ).toBeInTheDocument();
  });

  it("stands a peg doll for each elf and Santa", () => {
    render(<DioramaDirection />);
    for (const name of ["Bolt", "Holly", "Jinx", "Santa"]) {
      expect(
        screen.getByRole("img", { name: `${name}, wooden peg doll` }),
      ).toBeInTheDocument();
    }
  });

  it("places each plaque in its elf's lane and draws one bead per cheer", () => {
    const { container } = render(<DioramaDirection />);
    const lanes = [...container.querySelectorAll("[data-lane]")].map((plaque) =>
      plaque.getAttribute("data-lane"),
    );
    expect(lanes).toEqual(["bolt", "holly", "jinx", "bolt"]);
    const totalCheers = CHEERS.bolt + CHEERS.holly + CHEERS.jinx;
    expect(
      container.querySelectorAll('[aria-hidden="true"] > span:empty').length,
    ).toBeGreaterThanOrEqual(totalCheers);
  });
});
