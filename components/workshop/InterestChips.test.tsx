import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { copy } from "@/lib/copy";
import { INTERESTS_MAX } from "@/lib/schemas";

import { InterestChips } from "./InterestChips";

function Harness({
  initial = [],
  onChange,
}: {
  initial?: string[];
  onChange?: (interests: string[]) => void;
}) {
  const [interests, setInterests] = useState(initial);
  return (
    <InterestChips
      interests={interests}
      onChange={(next) => {
        setInterests(next);
        onChange?.(next);
      }}
    />
  );
}

function chips(): string[] {
  return [...document.querySelectorAll("[data-interest]")].map(
    (node) => node.getAttribute("data-interest") ?? "",
  );
}

const input = () => screen.getByLabelText(copy.form.labels.interests);

describe("InterestChips", () => {
  it("adds with Enter and with a comma, trimmed", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(input(), "  chess {Enter}");
    await user.type(input(), "tea, jam,");
    expect(chips()).toEqual(["chess", "tea", "jam"]);
    expect(input()).toHaveValue("");
  });

  it("ignores duplicates whatever the case", async () => {
    const user = userEvent.setup();
    render(<Harness initial={["Chess"]} />);
    await user.type(input(), "chess{Enter}");
    expect(chips()).toEqual(["Chess"]);
  });

  it("removes with the button and keeps focus on the input", async () => {
    const user = userEvent.setup();
    render(<Harness initial={["chess", "tea"]} />);
    await user.click(
      screen.getByRole("button", {
        name: `${copy.form.removeInterest}: chess`,
      }),
    );
    expect(chips()).toEqual(["tea"]);
    expect(input()).toHaveFocus();
  });

  it("removes the last one with Backspace on an empty input", async () => {
    const user = userEvent.setup();
    render(<Harness initial={["chess", "tea"]} />);
    await user.click(input());
    await user.keyboard("{Backspace}");
    expect(chips()).toEqual(["chess"]);
  });

  it("keeps a typed word when Backspace edits it", async () => {
    const user = userEvent.setup();
    render(<Harness initial={["chess"]} />);
    await user.type(input(), "te{Backspace}");
    expect(chips()).toEqual(["chess"]);
    expect(input()).toHaveValue("t");
  });

  it("stops at the limit and says why", async () => {
    const user = userEvent.setup();
    const full = Array.from({ length: INTERESTS_MAX }, (_, i) => `thing ${i}`);
    render(<Harness initial={full} />);
    await user.type(input(), "one more{Enter}");
    expect(chips()).toHaveLength(INTERESTS_MAX);
    expect(screen.getByText(copy.form.errors.interestsTooMany)).toBeVisible();
  });

  it("does not submit a surrounding form on Enter", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
    render(
      <form onSubmit={(event) => onSubmit(event.nativeEvent as SubmitEvent)}>
        <Harness />
      </form>,
    );
    await user.type(input(), "chess{Enter}{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("adds what's typed when focus leaves", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(input(), "kites");
    await user.tab();
    expect(chips()).toEqual(["kites"]);
  });

  it("shows the error it is given and marks the input invalid", () => {
    render(<InterestChips interests={[]} error="Nope" onChange={() => {}} />);
    expect(screen.getByText("Nope")).toBeVisible();
    expect(input()).toHaveAttribute("aria-invalid", "true");
    expect(input()).toHaveAccessibleDescription(/Nope/);
  });

  it("disables everything when disabled", () => {
    render(
      <InterestChips interests={["chess"]} disabled onChange={() => {}} />,
    );
    expect(input()).toBeDisabled();
    expect(screen.getByRole("button")).toBeDisabled();
  });
});
