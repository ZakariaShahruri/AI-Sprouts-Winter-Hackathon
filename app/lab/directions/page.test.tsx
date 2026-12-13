import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import DirectionsIndex from "./page";

vi.mock("./papercraft/fonts", () => ({
  paperDisplay: { variable: "pc-display" },
  paperBody: { variable: "pc-body" },
}));
vi.mock("./courtroom/fonts", () => ({
  courtDisplay: { variable: "ct-display" },
  courtBody: { variable: "ct-body" },
}));
vi.mock("./diorama/fonts", () => ({
  toyDisplay: { variable: "dio-display" },
  toyBody: { variable: "dio-body" },
}));

describe("Art directions index", () => {
  it("links to each direction with a preview", () => {
    render(<DirectionsIndex />);
    for (const slug of ["papercraft", "courtroom", "diorama"]) {
      const link = screen
        .getAllByRole("link")
        .find((candidate) => candidate.getAttribute("href")?.endsWith(slug));
      expect(link, slug).toBeDefined();
    }
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(3);
  });

  it("names each link after its direction", () => {
    render(<DirectionsIndex />);
    for (const name of ["Papercraft", "Courtroom", "Diorama"]) {
      expect(
        screen.getByRole("link", { name: new RegExp(name) }),
      ).toBeInTheDocument();
    }
  });
});
