import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CharacterFigure, ElfAvatar } from "@/components/debate/ElfAvatar";

describe("ElfAvatar", () => {
  it("draws Bolt with his rig in the given mood", () => {
    render(<ElfAvatar elf="bolt" mood="smug" />);
    const bolt = screen.getByRole("img", { name: "Bolt, smug" });
    expect(bolt).toHaveAttribute("data-character", "bolt");
  });

  it("shows Holly and Jinx as placeholders in their figure colour", () => {
    render(
      <>
        <ElfAvatar elf="holly" mood="teary" />
        <ElfAvatar elf="jinx" mood="gleeful" />
      </>,
    );
    const holly = screen.getByRole("img", { name: "Holly, teary" });
    expect(holly).toHaveAttribute("data-placeholder", "true");
    expect(holly.getAttribute("class")).toContain("fill-holly-figure");
    expect(
      screen.getByRole("img", { name: "Jinx, gleeful" }).getAttribute("class"),
    ).toContain("fill-jinx-figure");
  });

  it("draws Santa for the verdict", () => {
    render(<CharacterFigure character="santa" mood="delighted" />);
    expect(
      screen.getByRole("img", { name: "Santa, delighted" }),
    ).toBeInTheDocument();
  });
});
