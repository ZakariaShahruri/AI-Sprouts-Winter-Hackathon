import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import ContractsLab from "@/app/lab/contracts/page";

describe("contracts lab", () => {
  it("lists every preset plus the generic fixture", () => {
    render(<ContractsLab />);
    for (const label of [
      "Grandpa Walt",
      "Maya (age 9)",
      "Cousin Theo",
      "Anyone else",
    ]) {
      expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
    }
  });

  it("shows Walt first, with ideas, debate and verdict", () => {
    render(<ContractsLab />);
    expect(
      screen.getByRole("heading", { level: 2, name: "Grandpa Walt" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Pick:").parentElement).toHaveTextContent(
      "Bird Feeder with a Tiny Camera",
    );
    expect(
      screen.getByText(/Will nobody think of the puns/),
    ).toBeInTheDocument();
    expect(screen.getByText("Cheers:").parentElement).toHaveTextContent(
      "Bolt 1, Holly 3, Jinx 5",
    );
  });

  it("switches to another preset", async () => {
    render(<ContractsLab />);
    await userEvent.click(screen.getByRole("button", { name: "Cousin Theo" }));
    expect(
      screen.getByRole("heading", { level: 2, name: "Cousin Theo" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cousin Theo" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});
