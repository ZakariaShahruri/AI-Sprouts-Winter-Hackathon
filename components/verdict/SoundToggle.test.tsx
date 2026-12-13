import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { SoundToggle } from "@/components/verdict/SoundToggle";
import { isSoundOn, resetSoundForTests } from "@/lib/sound";

afterEach(() => {
  window.localStorage.clear();
  resetSoundForTests();
});

describe("SoundToggle", () => {
  it("is on by default and remembers being switched off", () => {
    render(<SoundToggle />);
    const toggle = screen.getByRole("button", { name: "Courtroom sound" });
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(isSoundOn()).toBe(false);
    expect(window.localStorage.getItem("santa-workshop:sound")).toBe("off");
  });

  it("starts off when the visitor muted it before", () => {
    window.localStorage.setItem("santa-workshop:sound", "off");
    render(<SoundToggle />);
    expect(
      screen.getByRole("button", { name: "Courtroom sound" }),
    ).toHaveAttribute("aria-pressed", "false");
  });

  it("survives a gesture with no AudioContext in the browser", () => {
    render(<SoundToggle />);
    expect(() => fireEvent.pointerDown(document.body)).not.toThrow();
  });
});
