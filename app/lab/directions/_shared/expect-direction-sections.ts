import { screen, within } from "@testing-library/react";
import { expect } from "vitest";

import { DEBATE, PRESETS, VERDICT } from "./mock-content";

export const SECTION_IDS = [
  "pitch",
  "tokens",
  "debate",
  "verdict",
  "intake",
] as const;

function section(container: HTMLElement, id: string): HTMLElement {
  const element = container.querySelector<HTMLElement>(
    `[data-section="${id}"]`,
  );
  expect(element, `missing section "${id}"`).not.toBeNull();
  return element as HTMLElement;
}

// Shared assertions for a direction page: every key section is present and
// carries the content the brief asks for.
export function expectDirectionSections(container: HTMLElement) {
  expect(
    screen.getByRole("heading", { level: 1 }).textContent?.length,
  ).toBeGreaterThan(0);

  const pitch = section(container, "pitch");
  expect(pitch.textContent).toMatch(/courtroom|court/i);

  const tokens = section(container, "tokens");
  for (const hex of tokens.querySelectorAll("[data-hex]")) {
    expect(hex.getAttribute("data-hex")).toMatch(/^#[0-9A-F]{6}$/);
  }
  expect(tokens.querySelectorAll("[data-hex]").length).toBeGreaterThanOrEqual(
    8,
  );
  for (const name of ["Bolt", "Holly", "Jinx", "Santa"]) {
    expect(
      within(tokens).getAllByText(new RegExp(name)).length,
    ).toBeGreaterThan(0);
  }

  const debate = section(container, "debate");
  for (const turn of DEBATE) {
    expect(debate.textContent).toContain(turn.text);
  }
  expect(within(debate).getByRole("textbox")).toBeInTheDocument();
  for (const count of ["4", "9", "12"]) {
    expect(debate.textContent).toContain(count);
  }

  const verdict = section(container, "verdict");
  for (const line of VERDICT.tagPoem) {
    expect(verdict.textContent).toContain(line);
  }
  for (const ruling of Object.values(VERDICT.rulings)) {
    expect(verdict.textContent).toContain(ruling);
  }
  expect(verdict.textContent).toContain(VERDICT.pick);
  expect(verdict.textContent).toContain(VERDICT.card.priceRange);

  const intake = section(container, "intake");
  const form = within(intake);
  expect(form.getByLabelText(/name/i)).toBeInTheDocument();
  expect(form.getByLabelText(/budget|exceed/i)).toBeInTheDocument();
  for (const preset of PRESETS) {
    expect(
      form.getByRole("button", { name: new RegExp(preset.name) }),
    ).toBeInTheDocument();
  }
}
