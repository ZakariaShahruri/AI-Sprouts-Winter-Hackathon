"use client";

import { useEffect, useState } from "react";

import { CategoryIcon } from "@/components/sketch/CategoryIcon";
import { fetchSketch } from "@/components/sketch/fetchSketch";
import { copy } from "@/lib/copy";
import type { Gift } from "@/lib/schemas";

/** Jinx's doodle of the gift; a category icon if it can't be drawn in time. */
export function GiftSketch({ gift }: { gift: Gift }) {
  const [svg, setSvg] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let current = true;
    fetchSketch(gift, controller.signal).then((result) => {
      if (current) setSvg(result);
    });
    return () => {
      current = false;
      controller.abort();
    };
  }, [gift]);

  return (
    <div
      role="img"
      aria-label={copy.verdict.tag.sketchAlt}
      className="mx-auto size-28 text-seal"
      data-gift-sketch={svg ? "drawn" : "icon"}
    >
      {svg ? (
        // Sanitised markup from lib/sketch/sanitize: allow-listed tags only.
        <div className="size-full" dangerouslySetInnerHTML={{ __html: svg }} />
      ) : (
        <CategoryIcon category={gift.category} />
      )}
    </div>
  );
}
