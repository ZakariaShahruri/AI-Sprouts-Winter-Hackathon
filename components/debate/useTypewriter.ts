"use client";

import { useEffect, useState } from "react";

import { prefersReducedMotion } from "@/components/verdict/motion";
import { charsIn, PACING, type Pacing } from "@/lib/pacing";

const TICK_MS = 50;

/**
 * Types `text` out at reading pace, never past what has arrived. A new `key`
 * starts from nothing. With `animate` off or reduced motion, shows it all.
 */
export function useTypewriter(
  text: string,
  key: string | number,
  animate: boolean,
  pacing: Pacing = PACING,
): string {
  const [typed, setTyped] = useState({ key, count: 0 });
  const count = typed.key === key ? typed.count : 0;
  const instant = !animate || prefersReducedMotion();
  const behind = !instant && count < text.length;

  useEffect(() => {
    if (!behind) return;
    let last = Date.now();
    const timer = window.setInterval(() => {
      const now = Date.now();
      const step = charsIn(now - last, pacing);
      last = now;
      setTyped((current) => ({
        key,
        count: Math.min(
          text.length,
          (current.key === key ? current.count : 0) + step,
        ),
      }));
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [behind, key, text.length, pacing]);

  return instant ? text : text.slice(0, Math.floor(count));
}
