import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { copy } from "@/lib/copy";
import { BUDGET_MAX, BUDGET_MIN } from "@/lib/schemas";

import { BudgetInput } from "./BudgetInput";

function Harness({ onChange }: { onChange: (value?: number) => void }) {
  const [value, setValue] = useState<number>();
  return (
    <BudgetInput
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
}

const input = () => screen.getByLabelText(copy.form.labels.budget);

describe("BudgetInput", () => {
  it("shows a dollar sign and asks for a numeric keypad", () => {
    render(<BudgetInput value={40} onChange={() => {}} />);
    expect(screen.getByText("$")).toBeVisible();
    expect(input()).toHaveAttribute("inputmode", "numeric");
    expect(input()).toHaveValue("40");
  });

  it("keeps whole dollars only", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await user.type(input(), "4a5");
    expect(input()).toHaveValue("45");
    expect(onChange).toHaveBeenLastCalledWith(45);
  });

  it("clamps to the schema limits", () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    fireEvent.change(input(), { target: { value: "250000" } });
    expect(onChange).toHaveBeenLastCalledWith(BUDGET_MAX);
    fireEvent.change(input(), { target: { value: "0" } });
    expect(onChange).toHaveBeenLastCalledWith(BUDGET_MIN);
  });

  it("is undefined when cleared", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await user.type(input(), "9{Backspace}");
    expect(onChange).toHaveBeenLastCalledWith(undefined);
  });

  it("shows its error and can be disabled", () => {
    render(
      <BudgetInput
        value={undefined}
        error="Set it"
        disabled
        onChange={() => {}}
      />,
    );
    expect(input()).toBeDisabled();
    expect(input()).toHaveAttribute("aria-invalid", "true");
    expect(input()).toHaveAccessibleDescription(/Set it/);
  });
});
