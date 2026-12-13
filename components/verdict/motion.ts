/**
 * True when the visitor asked for less motion. Also true when the browser
 * can't tell us: with no matchMedia, the verdict shows at once.
 */
export function prefersReducedMotion(): boolean {
  try {
    if (typeof window === "undefined" || !window.matchMedia) return true;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return true;
  }
}
