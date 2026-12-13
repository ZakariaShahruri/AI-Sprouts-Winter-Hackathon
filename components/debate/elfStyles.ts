import type { CSSProperties } from "react";

import type { CharacterId } from "@/lib/schemas";

/**
 * Per-character token classes. Written out in full so Tailwind sees them.
 */

/** The character's ink on paper. */
export const INK_CLASS: Record<CharacterId, string> = {
  bolt: "text-bolt-ink",
  holly: "text-holly-ink",
  jinx: "text-jinx-ink",
  santa: "text-santa-ink",
};

/** Placeholder art takes the character's figure colour. */
export const FIGURE_FILL: Record<CharacterId, string> = {
  bolt: "[&_circle]:fill-bolt-figure",
  holly: "[&_circle]:fill-holly-figure",
  jinx: "[&_circle]:fill-jinx-figure",
  santa: "[&_circle]:fill-santa-figure",
};

/** Sets --bench-plate for surface-bench and frame-portrait. */
export function plateStyle(id: CharacterId): CSSProperties {
  return { "--bench-plate": `var(--color-${id}-plate)` } as CSSProperties;
}
