import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Avatar } from "./Avatar";
import { BOLT_RIG } from "./characters/bolt/moods";
import { VARIANT_LAYERS } from "./rig";
import { CHARACTER_MOODS } from "./types";

function activeVariant(svg: Element, layer: string): string | null {
  const active = svg.querySelectorAll(
    `[data-layer="${layer}"] > [data-active="true"]`,
  );
  expect(active.length, `${layer} active count`).toBeLessThanOrEqual(1);
  return active[0]?.getAttribute("data-variant") ?? null;
}

describe("Avatar", () => {
  it.each(CHARACTER_MOODS.bolt)("shows Bolt's %s layers", (mood) => {
    render(<Avatar character="bolt" mood={mood} speaking={false} />);
    const svg = screen.getByRole("img", { name: `Bolt, ${mood}` });
    const config = BOLT_RIG.moods[mood];

    for (const layer of VARIANT_LAYERS) {
      expect(activeVariant(svg, layer), layer).toBe(config?.[layer]);
    }
    expect(svg.querySelector(".avatar__anim")).toHaveClass(
      `avatar-anim--${config?.anim}`,
    );
    expect(svg).toHaveAttribute("data-mood", mood);
  });

  it("always draws the body and head", () => {
    const { container } = render(
      <Avatar character="bolt" mood="smug" speaking={false} />,
    );
    expect(container.querySelector('[data-layer="body"]')).not.toBeNull();
    expect(container.querySelector('[data-layer="head"]')).not.toBeNull();
  });

  it("falls back to neutral for an unknown mood", () => {
    expect(() =>
      render(<Avatar character="bolt" mood="bewildered" speaking={false} />),
    ).not.toThrow();
    const svg = screen.getByRole("img", { name: "Bolt, neutral" });
    expect(activeVariant(svg, "mouth")).toBe(BOLT_RIG.moods.neutral?.mouth);
  });

  it("toggles the speaking class", () => {
    const { rerender } = render(
      <Avatar character="bolt" mood="neutral" speaking={false} />,
    );
    const svg = screen.getByRole("img");
    expect(svg).toHaveClass("avatar--listening");
    expect(svg).not.toHaveClass("avatar--speaking");

    rerender(<Avatar character="bolt" mood="neutral" speaking />);
    expect(svg).toHaveClass("avatar--speaking");
    expect(svg).not.toHaveClass("avatar--listening");
  });

  it("keeps the same layer nodes across a mood change so they can fade", () => {
    const { container, rerender } = render(
      <Avatar character="bolt" mood="neutral" speaking={false} />,
    );
    const smirk = container.querySelector(
      '[data-layer="mouth"] > [data-variant="smirk"]',
    );
    expect(smirk).toHaveAttribute("data-active", "false");

    rerender(<Avatar character="bolt" mood="smug" speaking={false} />);
    expect(
      container.querySelector('[data-layer="mouth"] > [data-variant="smirk"]'),
    ).toBe(smirk);
    expect(smirk).toHaveAttribute("data-active", "true");
  });

  it("hides decorative layers from assistive tech", () => {
    const { container } = render(
      <Avatar character="bolt" mood="neutral" speaking={false} />,
    );
    const svg = screen.getByRole("img", { name: "Bolt, neutral" });
    expect(svg.children).toHaveLength(1);
    expect(svg.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelectorAll("[data-layer]").length).toBeGreaterThan(
      0,
    );
  });

  it("sizes itself and passes className through", () => {
    render(
      <Avatar
        character="bolt"
        mood="neutral"
        speaking={false}
        size={48}
        className="extra"
      />,
    );
    const svg = screen.getByRole("img");
    expect(svg).toHaveAttribute("width", "48");
    expect(svg).toHaveAttribute("height", "48");
    expect(svg).toHaveClass("avatar", "avatar--bolt", "extra");
  });

  it("defaults to 96px", () => {
    render(<Avatar character="bolt" mood="neutral" speaking={false} />);
    expect(screen.getByRole("img")).toHaveAttribute("width", "96");
  });

  it("shows a labelled placeholder for characters not drawn yet", () => {
    render(<Avatar character="santa" mood="amused" speaking />);
    const svg = screen.getByRole("img", { name: "Santa, amused" });
    expect(svg).toHaveAttribute("data-placeholder", "true");
    expect(svg).toHaveClass("avatar--speaking");
  });

  it("falls back to a placeholder character's first mood", () => {
    render(<Avatar character="santa" mood="neutral" speaking={false} />);
    expect(
      screen.getByRole("img", { name: "Santa, pondering" }),
    ).toBeInTheDocument();
  });
});
