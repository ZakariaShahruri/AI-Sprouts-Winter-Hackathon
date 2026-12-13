import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Snow } from "@/components/workshop/Snow";
import { FLAKE_COUNT } from "@/components/workshop/snowFlakes";

const globalsCss = readFileSync(
  resolve(process.cwd(), "app/globals.css"),
  "utf8",
);

describe("Snow", () => {
  it("is decoration only: hidden from assistive tech and the pointer", () => {
    const { container } = render(<Snow />);
    const layer = container.querySelector("[data-snow]");
    expect(layer).toHaveAttribute("aria-hidden", "true");
    expect(layer).toHaveClass("pointer-events-none", "fixed");
    expect(layer?.querySelectorAll(".snow-flake")).toHaveLength(FLAKE_COUNT);
  });

  it("is switched off under reduced motion", () => {
    const blocks = globalsCss.split("@media (prefers-reduced-motion: reduce)");
    const hidesSnow = blocks
      .slice(1)
      .some((block) => /\.snow\s*{\s*display:\s*none/.test(block));
    expect(hidesSnow).toBe(true);
  });

  it("animates with transform only", () => {
    const start = globalsCss.indexOf("@keyframes snow-fall");
    const keyframes = globalsCss.slice(
      start,
      globalsCss.indexOf(".snow-flake"),
    );
    expect(keyframes).toMatch(/transform:/);
    expect(keyframes).not.toMatch(/\b(top|left|margin)\s*:/);
  });
});
