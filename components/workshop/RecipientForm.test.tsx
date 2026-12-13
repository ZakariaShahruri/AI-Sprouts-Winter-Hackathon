import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { copy } from "@/lib/copy";
import { getPreset } from "@/lib/presets";
import { RecipientSchema } from "@/lib/schemas";

import { petitionCopy } from "./petitionCopy";
import { RecipientForm } from "./RecipientForm";

const { labels, errors } = copy.form;
const submit = () => screen.getByRole("button", { name: petitionCopy.submit });

describe("RecipientForm", () => {
  it("reads as a petition with every control labelled", () => {
    render(<RecipientForm onSubmit={() => {}} />);
    expect(screen.getByText(petitionCopy.clauses.name)).toBeVisible();
    expect(screen.getByLabelText(labels.name)).toBeVisible();
    expect(
      screen.getByRole("group", { name: petitionCopy.clauses.ageGroup }),
    ).toBeVisible();
    for (const group of Object.values(copy.form.ageGroups)) {
      expect(screen.getByRole("radio", { name: group })).toBeVisible();
    }
    expect(screen.getByLabelText(labels.interests)).toBeVisible();
    expect(screen.getByLabelText(labels.budget)).toBeVisible();
    expect(screen.getByLabelText(labels.vibe)).toBeVisible();
  });

  it("shows no errors before anything is touched", () => {
    render(<RecipientForm onSubmit={() => {}} />);
    expect(document.querySelectorAll("[data-error]")).toHaveLength(0);
  });

  it("shows a field's error when focus leaves it", async () => {
    const user = userEvent.setup();
    render(<RecipientForm onSubmit={() => {}} />);
    await user.click(screen.getByLabelText(labels.name));
    await user.tab();
    expect(screen.getByText(errors.nameRequired)).toBeVisible();
    expect(screen.getByLabelText(labels.name)).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.queryByText(errors.budgetRequired)).toBeNull();
  });

  it("on a failed submit shows every error and focuses the first", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<RecipientForm onSubmit={onSubmit} />);
    await user.type(screen.getByLabelText(labels.name), "Aunt Bea");
    await user.click(submit());
    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      screen.getByText(petitionCopy.errors.ageGroupRequired),
    ).toBeVisible();
    expect(screen.getByText(errors.interestsRequired)).toBeVisible();
    expect(screen.getByText(errors.budgetRequired)).toBeVisible();
    expect(screen.getByRole("radio", { name: "Kid" })).toHaveFocus();
  });

  it("submits a payload that matches RecipientSchema", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<RecipientForm onSubmit={onSubmit} />);
    await user.type(screen.getByLabelText(labels.name), "  Aunt Bea  ");
    await user.click(screen.getByRole("radio", { name: "Adult" }));
    await user.type(screen.getByLabelText(labels.interests), "jigsaws, tea,");
    await user.type(screen.getByLabelText(labels.budget), "30");
    await user.type(screen.getByLabelText(labels.vibe), "cozy");
    await user.click(submit());

    const payload = onSubmit.mock.lastCall?.[0];
    expect(RecipientSchema.parse(payload)).toEqual(payload);
    expect(payload).toEqual({
      name: "Aunt Bea",
      ageGroup: "adult",
      interests: ["jigsaws", "tea"],
      budget: 30,
      vibe: "cozy",
    });
  });

  it("prefills from a recipient and passes its notes through", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const maya = getPreset("maya").recipient;
    render(<RecipientForm initialRecipient={maya} onSubmit={onSubmit} />);
    expect(screen.getByLabelText(labels.name)).toHaveValue("Maya");
    expect(screen.getByRole("radio", { name: "Kid" })).toBeChecked();
    await user.click(submit());
    expect(onSubmit).toHaveBeenCalledWith(maya);
  });

  it("shows a prefilled recipient's problems straight away", () => {
    render(
      <RecipientForm
        initialRecipient={{
          name: "",
          ageGroup: "kid",
          interests: [],
          budget: 0,
        }}
        onSubmit={() => {}}
      />,
    );
    expect(screen.getByText(errors.nameRequired)).toBeVisible();
    expect(screen.getByText(errors.interestsRequired)).toBeVisible();
    expect(screen.getByText(errors.budgetRange)).toBeVisible();
  });

  it("locks every control and the submit button while disabled", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <RecipientForm
        initialRecipient={getPreset("walt").recipient}
        disabled
        onSubmit={onSubmit}
      />,
    );
    expect(submit()).toBeDisabled();
    expect(screen.getByLabelText(labels.name)).toBeDisabled();
    expect(screen.getByLabelText(labels.budget)).toBeDisabled();
    await user.click(submit());
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
