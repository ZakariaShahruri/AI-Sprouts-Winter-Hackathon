import { render, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { waltFixture } from "@/lib/fixtures/walt";
import { PRESETS } from "@/lib/presets";
import { CHARACTER_COLORS, ROLE_COLORS } from "@/lib/tokens";

import TokensLab from "./page";

function section(container: HTMLElement, id: string): HTMLElement {
  const element = container.querySelector<HTMLElement>(
    `[data-section="${id}"]`,
  );
  expect(element, `missing section "${id}"`).not.toBeNull();
  return element as HTMLElement;
}

describe("Tokens lab", () => {
  it("shows a swatch with its hex for every role and character colour", () => {
    const { container } = render(<TokensLab />);
    const swatches = section(container, "swatches");
    const hexes = [...swatches.querySelectorAll("[data-hex]")].map((node) =>
      node.getAttribute("data-hex"),
    );
    for (const hex of Object.values(ROLE_COLORS)) {
      expect(hexes).toContain(hex);
    }
    for (const palette of Object.values(CHARACTER_COLORS)) {
      for (const hex of [palette.ink, palette.plate, palette.figure]) {
        expect(hexes).toContain(hex);
      }
    }
  });

  it("labels every size in the type scale", () => {
    const { container } = render(<TokensLab />);
    const type = section(container, "type");
    for (const name of ["fine", "body", "record", "speaker", "gift"]) {
      expect(type.textContent).toContain(`text-${name},`);
    }
  });

  it("puts the elves on benches in full colour, Bolt in two moods", () => {
    const { container } = render(<TokensLab />);
    const debate = within(section(container, "debate"));
    expect(debate.getByRole("img", { name: "Bolt, calculating" })).toBeTruthy();
    expect(debate.getByRole("img", { name: "Bolt, unimpressed" })).toBeTruthy();
    expect(debate.getByRole("img", { name: "Holly, swooning" })).toBeTruthy();
    expect(debate.getByRole("img", { name: "Jinx, gleeful" })).toBeTruthy();
    expect(container.textContent).not.toMatch(/silhouette/i);
  });

  it("writes four record lines and the heckle from the Walt fixture", () => {
    const { container } = render(<TokensLab />);
    const debate = section(container, "debate");
    const record = waltFixture.transcript.slice(0, 5);
    for (const entry of record) {
      if (entry.kind !== "cheers")
        expect(debate.textContent).toContain(entry.text);
    }
    expect(within(debate).getByRole("textbox")).toBeInTheDocument();
  });

  it("shows the cheer counts", () => {
    const { container } = render(<TokensLab />);
    const counts = Object.fromEntries(
      [...container.querySelectorAll("[data-cheers]")].map((node) => [
        node.getAttribute("data-cheers"),
        node.textContent,
      ]),
    );
    expect(counts).toEqual({ bolt: "1", holly: "3", jinx: "5" });
  });

  it("shows Santa's rulings, the picked gift and the seal", () => {
    const { container } = render(<TokensLab />);
    const verdict = section(container, "verdict");
    for (const ruling of Object.values(waltFixture.verdict.rulings)) {
      expect(verdict.textContent).toContain(ruling);
    }
    expect(verdict.querySelector("[data-pick]")?.textContent).toBe(
      "Bird Feeder with a Tiny Camera",
    );
    expect(verdict.querySelector(".seal")).not.toBeNull();
  });

  it("styles the petition fields and the three presets", () => {
    const { container } = render(<TokensLab />);
    const petition = within(section(container, "petition"));
    expect(petition.getByLabelText("Name")).toHaveValue("Grandpa Walt");
    expect(petition.getByLabelText("Budget")).toBeInTheDocument();
    expect(petition.getByRole("radio", { name: "Senior" })).toBeChecked();
    expect(
      petition.getByRole("button", { name: "birdwatching" }),
    ).toHaveAttribute("aria-pressed", "true");
    for (const preset of PRESETS) {
      expect(
        petition.getByRole("button", { name: preset.label }),
      ).toBeInTheDocument();
    }
  });

  it("uses no hard-coded colours in class names or styles", () => {
    const { container } = render(<TokensLab />);
    for (const element of container.querySelectorAll("main *")) {
      if (element.closest("svg")) continue; // avatar art has its own palette
      const classes = element.getAttribute("class") ?? "";
      const style = element.getAttribute("style") ?? "";
      expect(classes).not.toMatch(/#[0-9a-f]{3,6}/i);
      expect(style).not.toMatch(/#[0-9a-f]{3,6}|rgb\(/i);
    }
  });
});
