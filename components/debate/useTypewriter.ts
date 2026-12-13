"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import { prefersReducedMotion } from "@/components/verdict/motion";
import { charsIn, PACING, type Pacing } from "@/lib/pacing";

const TICK_MS = 50;

function subscribeMotion(listener: () => void): () => void {
  try {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    query.addEventListener("change", listener);
    return () => query.removeEventListener("change", listener);
  } catch {
    return () => {};
  }
}

/** Reduced motion, read the same way on the server and while hydrating. */
function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeMotion,
    prefersReducedMotion,
    () => false,
  );
}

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
  const reduced = useReducedMotion();
  const [typed, setTyped] = useState({ key, count: 0 });
  const count = typed.key === key ? typed.count : 0;
  const instant = !animate || reduced;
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
