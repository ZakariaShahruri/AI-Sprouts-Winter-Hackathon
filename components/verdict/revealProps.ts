import type { CSSProperties } from "react";

const HIDDEN: CSSProperties = { visibility: "hidden" };

/**
 * Props for a part of the judgment that waits its turn in the reveal. It
 * holds its space while hidden, so nothing jumps, and animates in when shown.
 */
export function revealProps(
  shown: boolean,
  className = "",
  enterClass = "reveal-enter",
): { className: string; style?: CSSProperties; "data-shown": boolean } {
  const classes = (extra: string) =>
    [className, extra].filter(Boolean).join(" ");
  return shown
    ? { className: classes(enterClass), "data-shown": true }
    : { className: classes(""), style: HIDDEN, "data-shown": false };
}
