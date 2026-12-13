import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CharacterFigure, ElfAvatar } from "@/components/debate/ElfAvatar";

describe("ElfAvatar", () => {
  it("draws Bolt with his rig in the given mood", () => {
    render(<ElfAvatar elf="bolt" mood="smug" />);
    const bolt = screen.getByRole("img", { name: "Bolt, smug" });
    expect(bolt).toHaveAttribute("data-character", "bolt");
  });

  it("draws Holly and Jinx with their rigs", () => {
    render(
      <>
        <ElfAvatar elf="holly" mood="teary" />
        <ElfAvatar elf="jinx" mood="gleeful" />
      </>,
    );
    expect(screen.getByRole("img", { name: "Holly, teary" })).toHaveAttribute(
      "data-character",
      "holly",
    );
    expect(screen.getByRole("img", { name: "Jinx, gleeful" })).toHaveAttribute(
      "data-character",
      "jinx",
    );
  });

  it("draws Santa for the verdict", () => {
    render(<CharacterFigure character="santa" mood="delighted" />);
    expect(
      screen.getByRole("img", { name: "Santa, delighted" }),
    ).toBeInTheDocument();
  });
});
