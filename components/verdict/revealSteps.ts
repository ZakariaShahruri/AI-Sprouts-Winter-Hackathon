import { PACING, readingHoldMs, type Pacing } from "@/lib/pacing";
import { ELF_IDS, type Verdict } from "@/lib/schemas";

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

/** One beat: wait `afterMs` after the previous beat, then show `step`. */
export type RevealBeat = {
  afterMs: number;
  step: number;
  /** With read aloud on, also wait for the voice to finish first. */
  waitForVoice?: boolean;
};

/** The fixed beats before anything needs reading. */
const OPENING: readonly RevealBeat[] = [
  { afterMs: 700, step: REVEAL_STEP.delighted },
  { afterMs: 700, step: REVEAL_STEP.ordered },
  { afterMs: 800, step: REVEAL_STEP.gift },
];

/** How long the tag and card show before the reveal counts as done. */
const CLOSING_MS = 1100;

/**
 * The reveal, spaced for reading: the gift and reason hold for as long as
 * they take to read (and until the voice is done), then each ruling does.
 */
export function revealPlan(
  verdict: Pick<Verdict, "reason" | "rulings">,
  pickName: string,
  pacing: Pacing = PACING,
): RevealBeat[] {
  const rulings = ELF_IDS.map((elf) => verdict.rulings[elf]);
  const hold = (text: string) => readingHoldMs(text.length, pacing);
  return [
    ...OPENING,
    {
      afterMs: hold(`${pickName} ${verdict.reason}`),
      step: REVEAL_STEP.firstRuling,
      waitForVoice: true,
    },
    ...rulings.map((ruling, index) => ({
      afterMs: hold(ruling),
      step:
        index < rulings.length - 1
          ? REVEAL_STEP.firstRuling + index + 1
          : REVEAL_STEP.tag,
    })),
    { afterMs: CLOSING_MS, step: REVEAL_STEP.done },
  ];
}

/** The reveal's length end to end, not counting any wait for the voice. */
export function revealDurationMs(plan: readonly RevealBeat[]): number {
  return plan.reduce((total, beat) => total + beat.afterMs, 0);
}

/** How many rulings are on show at a given step. */
export function rulingsShown(step: number): number {
  return Math.max(0, Math.min(3, step - REVEAL_STEP.firstRuling + 1));
}
