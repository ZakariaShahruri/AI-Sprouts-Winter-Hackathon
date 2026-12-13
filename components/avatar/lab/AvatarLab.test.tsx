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
});
