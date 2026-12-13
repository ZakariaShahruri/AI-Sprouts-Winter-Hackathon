import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { expectDirectionSections } from "../_shared/expect-direction-sections";
import CourtroomDirection from "./page";

vi.mock("./fonts", () => ({
  courtDisplay: { variable: "ct-display" },
  courtBody: { variable: "ct-body" },
}));

describe("Courtroom direction", () => {
  it("renders the pitch, tokens, debate, verdict and intake", () => {
    const { container } = render(<CourtroomDirection />);
    expectDirectionSections(container);
  });

  it("puts each elf on a bench with a brass nameplate", () => {
    render(<CourtroomDirection />);
    for (const name of ["Bolt", "Holly", "Jinx", "Santa"]) {
      expect(
        screen.getByRole("img", { name: `${name}, silhouette portrait` }),
      ).toBeInTheDocument();
    }
    expect(screen.getByText("Counsel for the Spectacular")).toBeInTheDocument();
  });

  it("writes the debate as a transcript with speaker labels", () => {
    render(<CourtroomDirection />);
    expect(screen.getAllByText(/^BOLT \(/)).toHaveLength(2);
    expect(screen.getByText("[From the gallery]")).toBeInTheDocument();
  });

  it("shows the award particulars as a table", () => {
    render(<CourtroomDirection />);
    expect(
      screen.getByRole("table", { name: "Particulars of the award" }),
    ).toBeInTheDocument();
  });
});
