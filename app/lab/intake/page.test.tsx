import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { petitionCopy } from "@/components/workshop/petitionCopy";
import { copy } from "@/lib/copy";
import { waltFixture } from "@/lib/fixtures/walt";

import IntakeLab from "./page";

function section(container: HTMLElement, id: string): HTMLElement {
  const element = container.querySelector<HTMLElement>(
    `[data-section="${id}"]`,
  );
  expect(element, `missing section "${id}"`).not.toBeNull();
  return element as HTMLElement;
}

describe("Intake lab", () => {
  it("renders every state", () => {
    const { container } = render(<IntakeLab />);
    for (const id of [
      "empty",
      "invalid",
      "disabled",
      "preset",
      "ideas-loading",
      "ideas-loaded",
    ]) {
      section(container, id);
    }
  });

  it("shows errors on the invalid petition only", () => {
    const { container } = render(<IntakeLab />);
    expect(
      within(section(container, "invalid")).getByText(
        copy.form.errors.nameRequired,
      ),
    ).toBeVisible();
    expect(
      section(container, "empty").querySelectorAll("[data-error]"),
    ).toHaveLength(0);
  });

  it("locks the waiting petition", () => {
    const { container } = render(<IntakeLab />);
    expect(
      within(section(container, "disabled")).getByRole("button", {
        name: petitionCopy.submit,
      }),
    ).toBeDisabled();
  });

  it("swaps the petition when another precedent is picked", async () => {
    const user = userEvent.setup();
    const { container } = render(<IntakeLab />);
    const preset = within(section(container, "preset"));
    expect(preset.getByLabelText(copy.form.labels.name)).toHaveValue(
      "Cousin Theo",
    );
    await user.click(preset.getByRole("button", { name: /Grandpa Walt/ }));
    expect(preset.getByLabelText(copy.form.labels.name)).toHaveValue(
      "Grandpa Walt",
    );
  });

  it("shows the Walt exhibits with their champions", () => {
    const { container } = render(<IntakeLab />);
    const loaded = section(container, "ideas-loaded");
    for (const gift of waltFixture.ideas) {
      expect(loaded.textContent).toContain(gift.name);
    }
    const champions = [...loaded.querySelectorAll("[data-champion]")].map(
      (node) => node.getAttribute("data-champion"),
    );
    expect(champions.sort()).toEqual(["bolt", "holly", "jinx"]);
    expect(
      within(section(container, "ideas-loading")).getByRole("status"),
    ).toBeVisible();
  });
});
