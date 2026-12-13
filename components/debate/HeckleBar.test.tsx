import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { HeckleBar } from "@/components/debate/HeckleBar";
import { HECKLE_MAX } from "@/lib/schemas";

function setup(disabled = false) {
  const onHeckle = vi.fn();
  render(<HeckleBar onHeckle={onHeckle} disabled={disabled} />);
  return {
    onHeckle,
    input: screen.getByLabelText("Address the court"),
    submit: screen.getByRole("button", { name: "Enter into the record" }),
  };
}

describe("HeckleBar", () => {
  it("trims the shout, sends it and clears the field", async () => {
    const { onHeckle, input } = setup();
    await userEvent.type(input, "   More puns!   {Enter}");
    expect(onHeckle).toHaveBeenCalledWith("More puns!");
    expect(input).toHaveValue("");
  });

  it("limits the shout to the schema's maximum", async () => {
    const { onHeckle, input, submit } = setup();
    expect(input).toHaveAttribute("maxLength", String(HECKLE_MAX));
    await userEvent.type(input, "a".repeat(HECKLE_MAX + 10));
    expect(input).toHaveValue("a".repeat(HECKLE_MAX));
    await userEvent.click(submit);
    expect(onHeckle.mock.calls[0]?.[0]).toHaveLength(HECKLE_MAX);
  });

  it("sends nothing when the shout is blank", async () => {
    const { onHeckle, input, submit } = setup();
    await userEvent.type(input, "    ");
    expect(submit).toBeDisabled();
    await userEvent.type(input, "{Enter}");
    expect(onHeckle).not.toHaveBeenCalled();
  });

  it("is disabled while disabled", () => {
    const { input, submit } = setup(true);
    expect(input).toBeDisabled();
    expect(submit).toBeDisabled();
  });
});
