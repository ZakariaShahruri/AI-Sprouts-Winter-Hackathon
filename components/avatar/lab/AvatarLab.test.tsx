import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { CHARACTER_MOODS } from "../types";
import { AvatarLab } from "./AvatarLab";

describe("AvatarLab", () => {
  it("shows Bolt at three sizes", () => {
    render(<AvatarLab />);
    const avatars = screen.getAllByRole("img", { name: "Bolt, neutral" });
    expect(avatars.map((svg) => svg.getAttribute("width"))).toEqual([
      "48",
      "96",
      "192",
    ]);
  });

  it("has a button for every mood and switches to it", async () => {
    const user = userEvent.setup();
    render(<AvatarLab />);

    for (const mood of CHARACTER_MOODS.bolt) {
      const button = screen.getByRole("button", { name: mood });
      await user.click(button);
      expect(button).toHaveAttribute("aria-pressed", "true");
      expect(
        screen.getAllByRole("img", { name: `Bolt, ${mood}` }),
      ).toHaveLength(3);
    }
  });

  it("toggles speaking on every avatar", async () => {
    const user = userEvent.setup();
    render(<AvatarLab />);

    await user.click(screen.getByRole("checkbox", { name: "Speaking" }));
    for (const svg of screen.getAllByRole("img")) {
      expect(svg).toHaveClass("avatar--speaking");
    }

    await user.click(screen.getByRole("checkbox", { name: "Speaking" }));
    for (const svg of screen.getAllByRole("img")) {
      expect(svg).toHaveClass("avatar--listening");
    }
  });

  it("switches to every character, starting on their first mood", async () => {
    const user = userEvent.setup();
    render(<AvatarLab />);

    for (const [character, name] of [
      ["holly", "Holly"],
      ["jinx", "Jinx"],
      ["santa", "Santa"],
    ] as const) {
      await user.click(screen.getByRole("button", { name }));
      const first = CHARACTER_MOODS[character][0];
      expect(
        screen.getAllByRole("img", { name: `${name}, ${first}` }),
      ).toHaveLength(3);
      for (const mood of CHARACTER_MOODS[character]) {
        expect(screen.getByRole("button", { name: mood })).toBeInTheDocument();
      }
    }
  });
});
