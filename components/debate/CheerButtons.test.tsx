import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CheerButtons } from "@/components/debate/CheerButtons";

const TALLY = { bolt: 1, holly: 3, jinx: 5 };

describe("CheerButtons", () => {
  it("has one applaud button per elf showing its count", () => {
    render(<CheerButtons tally={TALLY} onCheer={() => {}} />);
    expect(
      screen.getAllByRole("button").map((button) => button.textContent),
    ).toEqual(["Applaud Bolt1", "Applaud Holly3", "Applaud Jinx5"]);
  });

  it("fires onCheer with the elf", async () => {
    const onCheer = vi.fn();
    render(<CheerButtons tally={TALLY} onCheer={onCheer} />);
    await userEvent.click(
      screen.getByRole("button", { name: /Applaud Holly/ }),
    );
    await userEvent.click(screen.getByRole("button", { name: /Applaud Bolt/ }));
    expect(onCheer.mock.calls).toEqual([["holly"], ["bolt"]]);
  });

  it("does nothing while disabled", async () => {
    const onCheer = vi.fn();
    render(<CheerButtons tally={TALLY} onCheer={onCheer} disabled />);
    await userEvent.click(screen.getByRole("button", { name: /Applaud Jinx/ }));
    expect(onCheer).not.toHaveBeenCalled();
  });
});
