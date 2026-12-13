import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Avatar } from "./Avatar";

// Every character is drawn now, so pretend none are to test the fallback.
vi.mock("./registry", () => ({ getRig: () => undefined }));

describe("Avatar without a drawn rig", () => {
  it("shows a labelled placeholder", () => {
    render(<Avatar character="santa" mood="amused" speaking />);
    const svg = screen.getByRole("img", { name: "Santa, amused" });
    expect(svg).toHaveAttribute("data-placeholder", "true");
    expect(svg).toHaveClass("avatar--speaking");
  });

  it("falls back to the character's first mood", () => {
    render(<Avatar character="santa" mood="neutral" speaking={false} />);
    expect(
      screen.getByRole("img", { name: "Santa, pondering" }),
    ).toBeInTheDocument();
  });
});
