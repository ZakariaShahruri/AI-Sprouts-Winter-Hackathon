import { afterEach, describe, expect, it, vi } from "vitest";

const voices = vi.hoisted(() => ({
  on: true,
  spoken: [] as string[],
  cancels: 0,
}));

vi.mock("@/lib/voices", () => ({
  cancelSpeech: () => {
    voices.cancels += 1;
  },
  isReadAloudOn: () => voices.on,
  speak: (who: string) => voices.spoken.push(who),
}));

import {
  canStepBack,
  exitReview,
  getReviewIndex,
  isReviewing,
  stepBack,
  stepForward,
  whenLive,
} from "@/components/debate/reviewCursor";
import { genericFixture } from "@/lib/fixtures/generic";
import type { TranscriptEntry } from "@/lib/schemas";

const all = genericFixture.transcript.filter((entry) => entry.kind === "elf");
const three: TranscriptEntry[] = all.slice(0, 3);

afterEach(() => {
  exitReview();
  voices.on = true;
  voices.spoken = [];
  voices.cancels = 0;
});

describe("review cursor", () => {
  it("can't step back from the first turn", () => {
    expect(canStepBack(three.slice(0, 1), false)).toBe(false);
    stepBack(three.slice(0, 1), false);
    expect(isReviewing()).toBe(false);
  });

  it("steps back from the newest finished turn, then further", () => {
    stepBack(three, false);
    expect(getReviewIndex()).toBe(1);
    stepBack(three, false);
    expect(getReviewIndex()).toBe(0);
    expect(canStepBack(three, false)).toBe(false);
    stepBack(three, false);
    expect(getReviewIndex()).toBe(0);
  });

  it("steps back to the newest finished turn while one streams", () => {
    stepBack(three, true);
    expect(getReviewIndex()).toBe(2);
  });

  it("re-speaks the reviewed turn when read aloud is on", () => {
    stepBack(three, false);
    expect(voices.spoken).toEqual([(three[1] as { elf: string }).elf]);
    expect(voices.cancels).toBeGreaterThan(0);
    voices.on = false;
    stepBack(three, false);
    expect(voices.spoken).toHaveLength(1);
  });

  it("steps forward back to live and releases the debate", async () => {
    const signal = new AbortController().signal;
    stepBack(three, false);
    stepBack(three, false);
    let live = false;
    const waiting = whenLive(signal).then((waited) => {
      live = true;
      return waited;
    });
    stepForward(three);
    expect(getReviewIndex()).toBe(1);
    await Promise.resolve();
    expect(live).toBe(false);
    stepForward(three);
    expect(getReviewIndex()).toBe(2);
    stepForward(three);
    expect(isReviewing()).toBe(false);
    await expect(waiting).resolves.toBe(true);
  });

  it("does not wait when live, and lets go on abort", async () => {
    const controller = new AbortController();
    await expect(whenLive(controller.signal)).resolves.toBe(false);
    stepBack(three, false);
    const waiting = whenLive(controller.signal);
    controller.abort();
    await expect(waiting).resolves.toBe(true);
  });
});
