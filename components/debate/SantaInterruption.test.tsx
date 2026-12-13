import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SantaInterruption } from "@/components/debate/SantaInterruption";
import { copy } from "@/lib/copy";

describe("SantaInterruption", () => {
  it("shows the bench label and the line", () => {
    render(
      <ul>
        <SantaInterruption text="Mind the budget." line={3} />
      </ul>,
    );
    expect(screen.getByText(copy.court.fromBench)).toBeTruthy();
    expect(screen.getByText(/Mind the budget\./)).toBeTruthy();
  });
});
