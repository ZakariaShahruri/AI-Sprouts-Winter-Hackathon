/** The beats of Santa's reveal, in order. */
export const REVEAL_STEP = {
  strike: 0,
  delighted: 1,
  ordered: 2,
  gift: 3,
  firstRuling: 4,
  tag: 7,
  done: 8,
} as const;

/** When each beat lands, in ms from the start. About 6 s end to end. */
export const REVEAL_SCHEDULE: readonly (readonly [at: number, step: number])[] =
  [
    [700, REVEAL_STEP.delighted],
    [1400, REVEAL_STEP.ordered],
    [2200, REVEAL_STEP.gift],
    [3000, REVEAL_STEP.firstRuling],
    [3600, REVEAL_STEP.firstRuling + 1],
    [4200, REVEAL_STEP.firstRuling + 2],
    [4900, REVEAL_STEP.tag],
    [6000, REVEAL_STEP.done],
  ];

export const REVEAL_DURATION_MS = 6000;

/** How many rulings are on show at a given step. */
export function rulingsShown(step: number): number {
  return Math.max(0, Math.min(3, step - REVEAL_STEP.firstRuling + 1));
}
