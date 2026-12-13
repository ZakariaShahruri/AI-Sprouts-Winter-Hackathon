import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { PRESETS } from "@/lib/presets";

import { petitionCopy } from "./petitionCopy";
import { PresetChips } from "./PresetChips";

describe("PresetChips", () => {
  it("files each preset as a numbered case", () => {
    render(<PresetChips presets={PRESETS} onPick={() => {}} />);
    expect(
      screen.getByRole("heading", { name: petitionCopy.presetsHeading }),
    ).toBeVisible();
    PRESETS.forEach((preset, index) => {
      const button = screen.getByRole("button", {
        name: new RegExp(preset.label.replace(/[()]/g, "\\$&")),
      });
      expect(button).toHaveTextContent(`Case ${index + 1}`);
    });
  });

  it("calls onPick with the preset, from the keyboard too", async () => {
    const user = userEvent.setup();
    const onPick = vi.fn();
    render(<PresetChips presets={PRESETS} onPick={onPick} />);
    await user.click(screen.getByRole("button", { name: /Grandpa Walt/ }));
    expect(onPick).toHaveBeenLastCalledWith(PRESETS[0]);
    await user.tab();
    await user.keyboard("{Enter}");
    expect(onPick).toHaveBeenLastCalledWith(PRESETS[1]);
  });

  it("does nothing while disabled", async () => {
    const user = userEvent.setup();
    const onPick = vi.fn();
    render(<PresetChips presets={PRESETS} disabled onPick={onPick} />);
    for (const button of screen.getAllByRole("button")) {
      expect(button).toBeDisabled();
      await user.click(button);
    }
    expect(onPick).not.toHaveBeenCalled();
  });
});
