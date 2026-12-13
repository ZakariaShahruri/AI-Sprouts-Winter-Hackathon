import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { AVATAR_ANIMS } from "./rig";

const css = readFileSync(
  fileURLToPath(new URL("./avatar.css", import.meta.url)),
  "utf8",
);

function reducedMotionBlock(): string {
  const start = css.indexOf("@media (prefers-reduced-motion: reduce)");
  expect(start, "reduced-motion media query").toBeGreaterThan(-1);
  return css.slice(start);
}

describe("avatar.css", () => {
  it("turns off every animation and transition under reduced motion", () => {
    const block = reducedMotionBlock();
    expect(block).toMatch(/\.avatar \*/);
    expect(block).toMatch(/animation:\s*none\s*!important/);
    expect(block).toMatch(/transition:\s*none\s*!important/);
  });

  it("styles the speaking and listening states", () => {
    expect(css).toMatch(/\.avatar--speaking \.avatar__mouth\s*{/);
    expect(css).toMatch(/\.avatar--speaking \.avatar__motion\s*{/);
    expect(css).toMatch(/\.avatar--listening \.avatar__motion\s*{/);
  });

  it("cross-fades variants in about 200ms", () => {
    expect(css).toMatch(/transition:\s*opacity 200ms/);
  });

  it("has a class for every mood animation except none", () => {
    for (const anim of AVATAR_ANIMS.filter((name) => name !== "none")) {
      expect(css, anim).toContain(`.avatar-anim--${anim} {`);
    }
  });

  it("only animates transform and opacity", () => {
    const keyframeBodies = css.match(/@keyframes[^{]+{([\s\S]*?)\n}/g) ?? [];
    expect(keyframeBodies.length).toBeGreaterThan(0);
    for (const body of keyframeBodies) {
      const properties = [...body.matchAll(/([a-z-]+):/g)].map((m) => m[1]);
      for (const property of properties) {
        expect(["transform", "opacity"]).toContain(property);
      }
    }
  });
});
