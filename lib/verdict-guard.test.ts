import { describe, expect, it, vi } from "vitest";

import { FIXTURE_IDS, FIXTURES } from "@/lib/fixtures/registry";
import { waltFixture } from "@/lib/fixtures/walt";
import {
  CROWD_NOTE_MAX,
  RULING_MAX,
  TAG_LINE_MAX,
  VERDICT_REASON_MAX,
  VerdictSchema,
  type SantaRequest,
  type Verdict,
} from "@/lib/schemas";
import {
  checkVerdict,
  fallbackVerdict,
  guardVerdict,
  hasAffordableGift,
} from "@/lib/verdict-guard";

const walt: SantaRequest = {
  recipient: waltFixture.recipient,
  gifts: waltFixture.ideas,
  transcript: waltFixture.transcript,
};
const good: Verdict = waltFixture.verdict;
const unknownPick: Verdict = { ...good, pickGiftId: "walt-pony" };

// Walt's budget is $40; squeeze it so the camera feeder ($39) no longer fits.
const tight: SantaRequest = {
  ...walt,
  recipient: { ...walt.recipient, budget: 30 },
};

class FormatError extends Error {}
const retryFormatErrors = (error: unknown) => error instanceof FormatError;

describe("checkVerdict", () => {
  it("accepts an in-budget pick from the list", () => {
    expect(checkVerdict(good, walt)).toEqual({ ok: true });
  });

  it("rejects an unknown gift id and lists the real ones", () => {
    const check = checkVerdict(unknownPick, walt);
    expect(check.ok).toBe(false);
    if (!check.ok) {
      expect(check.reason).toContain('"walt-pony" is not on the list');
      expect(check.reason).toContain('"walt-journal"');
    }
  });

  it("rejects an over-budget pick", () => {
    const check = checkVerdict(good, tight);
    expect(check.ok).toBe(false);
    if (!check.ok) expect(check.reason).toContain("over the $30 budget");
  });

  it("rejects a verdict that breaks the schema", () => {
    const check = checkVerdict({ ...good, reason: "" }, walt);
    expect(check.ok).toBe(false);
  });
});

describe("fallbackVerdict", () => {
  it.each(FIXTURE_IDS)("passes VerdictSchema for the %s fixture", (id) => {
    const fixture = FIXTURES[id];
    const verdict = fallbackVerdict({
      recipient: fixture.recipient,
      gifts: fixture.ideas,
      transcript: fixture.transcript,
    });
    expect(verdict).toBeDefined();
    expect(VerdictSchema.safeParse(verdict).success).toBe(true);
    expect(
      checkVerdict(verdict!, {
        recipient: fixture.recipient,
        gifts: fixture.ideas,
        transcript: fixture.transcript,
      }),
    ).toEqual({ ok: true });
  });

  it("picks the in-budget gift with the most support", () => {
    // Jinx's feeder has 1 + 5 cheers, but at $30 only cheaper gifts fit.
    expect(fallbackVerdict(walt)?.pickGiftId).toBe("walt-camera-feeder");
    expect(fallbackVerdict(tight)?.pickGiftId).toBe("walt-journal");
  });

  it("gives each elf a ruling about their own pick", () => {
    const verdict = fallbackVerdict(walt)!;
    expect(verdict.rulings.bolt).toContain("Lap Desk for Crosswords");
    expect(verdict.rulings.holly).toContain("Winter Birding Journal");
    expect(verdict.rulings.jinx).toContain("and so do I");
  });

  it("nods to the crowd only when there was one", () => {
    expect(fallbackVerdict(walt)?.crowdNote).toContain("loudest for Jinx");
    expect(fallbackVerdict({ ...walt, transcript: [] })?.crowdNote).toBe(
      undefined,
    );
    const heckleOnly = fallbackVerdict({
      ...walt,
      transcript: [{ kind: "heckle", text: "More puns!" }],
    });
    expect(heckleOnly?.crowdNote).toContain("heckles and all");
  });

  it("stays within every limit with long names", () => {
    const longName = "A".repeat(40);
    const longGift = {
      ...walt.gifts[0]!,
      name: "B".repeat(80),
      whyItFits: "C".repeat(140),
    };
    const verdict = fallbackVerdict({
      recipient: { ...walt.recipient, name: longName },
      gifts: [longGift, ...walt.gifts.slice(1)],
      transcript: [
        {
          kind: "elf",
          elf: "bolt",
          text: "Hi.",
          mood: "neutral",
          championGiftId: longGift.id,
        },
        { kind: "cheers", tally: { bolt: 9, holly: 0, jinx: 0 } },
      ],
    })!;
    expect(VerdictSchema.safeParse(verdict).success).toBe(true);
    expect(verdict.reason.length).toBeLessThanOrEqual(VERDICT_REASON_MAX);
    expect(verdict.rulings.bolt.length).toBeLessThanOrEqual(RULING_MAX);
    expect(verdict.crowdNote!.length).toBeLessThanOrEqual(CROWD_NOTE_MAX);
    for (const line of verdict.tagPoem) {
      expect(line.length).toBeLessThanOrEqual(TAG_LINE_MAX);
    }
  });

  it("keeps the price range inside the budget", () => {
    const verdict = fallbackVerdict(walt)!;
    expect(verdict.card.priceRange).toBe("$30 to $40");
  });

  it("is undefined when nothing fits the budget", () => {
    const broke = { ...walt, recipient: { ...walt.recipient, budget: 5 } };
    expect(hasAffordableGift(broke)).toBe(false);
    expect(fallbackVerdict(broke)).toBeUndefined();
  });
});

describe("guardVerdict", () => {
  it("returns a good verdict straight away", async () => {
    const ask = vi.fn().mockResolvedValue(good);
    const outcome = await guardVerdict(walt, ask, retryFormatErrors);
    expect(outcome).toEqual({ verdict: good, source: "model" });
    expect(ask).toHaveBeenCalledTimes(1);
    expect(ask).toHaveBeenCalledWith(undefined);
  });

  it("re-asks once with the reason when the pick is over budget", async () => {
    const fixed: Verdict = { ...good, pickGiftId: "walt-journal" };
    const ask = vi
      .fn()
      .mockResolvedValueOnce(good)
      .mockResolvedValueOnce(fixed);
    const outcome = await guardVerdict(tight, ask, retryFormatErrors);
    expect(outcome).toEqual({ verdict: fixed, source: "retry" });
    expect(ask).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining("over the $30 budget"),
    );
  });

  it("falls back when the re-ask is over budget too", async () => {
    const ask = vi.fn().mockResolvedValue(good);
    const outcome = await guardVerdict(tight, ask, retryFormatErrors);
    expect(ask).toHaveBeenCalledTimes(2);
    expect(outcome.source).toBe("fallback");
    expect(outcome.verdict.pickGiftId).toBe("walt-journal");
    expect(checkVerdict(outcome.verdict, tight)).toEqual({ ok: true });
  });

  it("falls back when the pick is an unknown gift id twice", async () => {
    const ask = vi.fn().mockResolvedValue(unknownPick);
    const outcome = await guardVerdict(walt, ask, retryFormatErrors);
    expect(ask).toHaveBeenCalledTimes(2);
    expect(outcome.source).toBe("fallback");
    expect(VerdictSchema.safeParse(outcome.verdict).success).toBe(true);
  });

  it("re-asks once after bad output, then falls back", async () => {
    const ask = vi.fn().mockRejectedValue(new FormatError());
    const outcome = await guardVerdict(walt, ask, retryFormatErrors);
    expect(ask).toHaveBeenCalledTimes(2);
    expect(ask).toHaveBeenNthCalledWith(2, expect.stringContaining("format"));
    expect(outcome.source).toBe("fallback");
  });

  it("goes straight to the fallback after a network error", async () => {
    const ask = vi.fn().mockRejectedValue(new Error("timeout"));
    const outcome = await guardVerdict(walt, ask, retryFormatErrors);
    expect(ask).toHaveBeenCalledTimes(1);
    expect(outcome.source).toBe("fallback");
  });

  it("falls back when the re-ask throws", async () => {
    const ask = vi
      .fn()
      .mockResolvedValueOnce(unknownPick)
      .mockRejectedValueOnce(new Error("boom"));
    const outcome = await guardVerdict(walt, ask, retryFormatErrors);
    expect(outcome.source).toBe("fallback");
  });
});

describe("checkVerdict family-friendly filter", () => {
  it("rejects a verdict with a word that has a double meaning", () => {
    const request = {
      recipient: waltFixture.recipient,
      gifts: waltFixture.ideas,
      transcript: waltFixture.transcript,
    };
    const verdict = {
      ...waltFixture.verdict,
      reason: "A tit feeder for Walt.",
    };
    expect(checkVerdict(verdict, request).ok).toBe(false);
  });
});
