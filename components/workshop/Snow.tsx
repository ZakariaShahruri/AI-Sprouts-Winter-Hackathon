import type { CSSProperties } from "react";

import { makeSnowFlakes } from "@/components/workshop/snowFlakes";

const FLAKES = makeSnowFlakes();

/**
 * Light snow falling behind the page. Decoration only: hidden from
 * assistive tech, ignores the pointer, and globals.css hides it under
 * reduced motion.
 */
export function Snow() {
  return (
    <div
      aria-hidden="true"
      className="snow pointer-events-none fixed inset-0 overflow-hidden"
      data-snow
    >
      {FLAKES.map((flake, index) => (
        <span
          key={index}
          className="snow-flake absolute -top-4 rounded-seal bg-surface-paper"
          style={
            {
              left: `${flake.left}%`,
              width: flake.size,
              height: flake.size,
              opacity: flake.opacity,
              animationDuration: `${flake.duration}s`,
              animationDelay: `${flake.delay}s`,
              "--snow-drift": `${flake.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
