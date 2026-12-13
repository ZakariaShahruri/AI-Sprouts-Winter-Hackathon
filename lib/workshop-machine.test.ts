import { describe, expect, it } from "vitest";

import { elfTurns } from "@/lib/fixtures/fixture";
import { FIXTURE_IDS, FIXTURES } from "@/lib/fixtures/registry";
import { getPreset } from "@/lib/presets";
import {
  EXCLUDE_MAX,
  HECKLE_MAX,
  TRANSCRIPT_MAX,
  TranscriptSchema,
  type ElfEntry,
} from "@/lib/schemas";

import {
  DEBATE_ORDER,
  DEBATE_TURNS,
  MAX_PENDING_HECKLES,
  elfTurnRequest,
  ideasRequest,
  initialWorkshopState,
  nextExclude,
  previousChampion,
  santaRequest,
  selectChampionsByGift,
  selectDebateStageProps,
  selectIdeaCardsProps,
  selectPick,
  selectSantaRevealProps,
  selectTurnStatus,
  workshopReducer,
  type WorkshopAction,
  type WorkshopState,
} from "./workshop-machine";

const walt = getPreset("walt").recipient;
const fixture = FIXTURES.walt;
const gifts = fixture.ideas;
const verdict = fixture.verdict;

function reduce(
  actions: WorkshopAction[],
  state: WorkshopState = initialWorkshopState,
): WorkshopState {
  return actions.reduce(workshopReducer, state);
}

/** A finished turn for whoever is up, based on the Walt fixture. */
function entryFor(state: WorkshopState): ElfEntry {
  const elf = state.turn!.elf;
  const recorded = elfTurns(fixture.transcript).find(
    (entry) => entry.elf === elf,
  )!;
  return { ...recorded, elf };
}

function playTurn(state: WorkshopState): WorkshopState {
  const started = workshopReducer(state, { type: "turn-started" });
  return workshopReducer(started, {
    type: "turn-completed",
    entry: entryFor(started),
  });
}

const ready = reduce([
  { type: "ideas-requested", recipient: walt, exclude: [] },
  { type: "ideas-loaded", gifts },
]);
const debating = workshopReducer(ready, { type: "debate-started" });

function finishedDebate(): WorkshopState {
  let state = debating;
  for (let turn = 0; turn < DEBATE_TURNS; turn++) state = playTurn(state);
  return state;
}

describe("debate order", () => {
  it("is Bolt, Holly, Jinx, then Bolt, Jinx, Holly", () => {
    expect(DEBATE_ORDER).toEqual([
      { elf: "bolt", round: 1 },
      { elf: "holly", round: 1 },
      { elf: "jinx", round: 1 },
      { elf: "bolt", round: 2 },
      { elf: "jinx", round: 2 },
      { elf: "holly", round: 2 },
    ]);
  });

  it("matches the speaking order of every recorded fixture", () => {
    for (const id of FIXTURE_IDS) {
      const speakers = FIXTURES[id].transcript.flatMap((entry) =>
        entry.kind === "elf" ? [entry.elf] : [],
      );
      expect(speakers, id).toEqual(DEBATE_ORDER.map(({ elf }) => elf));
    }
  });
});

describe("ideas", () => {
  it("goes idle -> ideas-loading -> ideas-ready", () => {
    const loading = workshopReducer(initialWorkshopState, {
      type: "ideas-requested",
      recipient: walt,
      exclude: ["Socks"],
    });
    expect(loading).toMatchObject({
      phase: "ideas-loading",
      recipient: walt,
      exclude: ["Socks"],
    });
    expect(ideasRequest(loading)).toEqual({
      recipient: walt,
      exclude: ["Socks"],
    });
    const done = workshopReducer(loading, { type: "ideas-loaded", gifts });
    expect(done).toMatchObject({ phase: "ideas-ready", gifts });
  });

  it("leaves exclude out of the request when empty", () => {
    expect(ideasRequest(ready)).toEqual({ recipient: walt });
    expect(ideasRequest(initialWorkshopState)).toBeUndefined();
  });

  it("goes to error when ideas fail, and can ask again from there", () => {
    const failed = reduce([
      { type: "ideas-requested", recipient: walt, exclude: [] },
      { type: "ideas-failed", message: "boom" },
    ]);
    expect(failed).toMatchObject({
      phase: "error",
      error: { step: "ideas", message: "boom" },
    });
    const again = workshopReducer(failed, {
      type: "ideas-requested",
      recipient: walt,
      exclude: [],
    });
    expect(again.phase).toBe("ideas-loading");
    expect(again.error).toBeUndefined();
  });

  it("ignores ideas answers outside ideas-loading", () => {
    expect(workshopReducer(debating, { type: "ideas-loaded", gifts: [] })).toBe(
      debating,
    );
    expect(
      workshopReducer(initialWorkshopState, {
        type: "ideas-failed",
        message: "late",
      }),
    ).toBe(initialWorkshopState);
  });

  it("won't request ideas mid-debate or mid-judging", () => {
    const request: WorkshopAction = {
      type: "ideas-requested",
      recipient: walt,
      exclude: [],
    };
    expect(workshopReducer(debating, request)).toBe(debating);
    const judging = workshopReducer(finishedDebate(), {
      type: "judging-started",
    });
    expect(workshopReducer(judging, request)).toBe(judging);
  });
});

describe("debate", () => {
  it("starts from ideas-ready only", () => {
    expect(debating).toMatchObject({
      phase: "debating",
      turnIndex: 0,
      transcript: [],
    });
    expect(
      workshopReducer(initialWorkshopState, { type: "debate-started" }),
    ).toBe(initialWorkshopState);
  });

  it("streams a turn and then adds it to the transcript", () => {
    const started = workshopReducer(debating, { type: "turn-started" });
    expect(started.turn).toEqual({
      elf: "bolt",
      round: 1,
      text: "",
      status: "streaming",
    });
    expect(selectTurnStatus(started)).toBe("streaming");

    const progressed = workshopReducer(started, {
      type: "turn-progress",
      text: "Let's be",
    });
    expect(progressed.turn?.text).toBe("Let's be");

    const entry = entryFor(started);
    const done = workshopReducer(progressed, { type: "turn-completed", entry });
    expect(done.transcript).toEqual([entry]);
    expect(done.moods.bolt).toBe(entry.mood);
    expect(done.turnIndex).toBe(1);
    expect(done.turn).toBeUndefined();
  });

  it("won't start a turn while one is streaming", () => {
    const started = workshopReducer(debating, { type: "turn-started" });
    expect(workshopReducer(started, { type: "turn-started" })).toBe(started);
  });

  it("ignores progress and results when nothing is streaming", () => {
    expect(
      workshopReducer(debating, { type: "turn-progress", text: "x" }),
    ).toBe(debating);
    expect(
      workshopReducer(debating, { type: "turn-failed", message: "" }),
    ).toBe(debating);
    const started = workshopReducer(debating, { type: "turn-started" });
    const wrongElf = { ...entryFor(started), elf: "jinx" as const };
    expect(
      workshopReducer(started, { type: "turn-completed", entry: wrongElf }),
    ).toBe(started);
  });

  it("marks only the failed turn, then retries it with the debate kept", () => {
    const afterOne = playTurn(debating);
    const started = workshopReducer(afterOne, { type: "turn-started" });
    const partial = workshopReducer(started, {
      type: "turn-progress",
      text: "It's not about",
    });
    const failed = workshopReducer(partial, {
      type: "turn-failed",
      message: "cut",
    });
    expect(failed.turn).toMatchObject({
      elf: "holly",
      status: "failed",
      text: "It's not about",
    });
    expect(failed.transcript).toHaveLength(1);

    const retried = workshopReducer(failed, { type: "turn-started" });
    expect(retried.turn).toMatchObject({
      elf: "holly",
      status: "streaming",
      text: "",
    });
    expect(retried.transcript).toEqual(failed.transcript);
  });

  it("can skip a failed turn and carry on", () => {
    const failed = reduce(
      [{ type: "turn-started" }, { type: "turn-failed", message: "x" }],
      debating,
    );
    const skipped = workshopReducer(failed, { type: "turn-skipped" });
    expect(skipped.turnIndex).toBe(1);
    expect(skipped.turn).toBeUndefined();
    expect(workshopReducer(debating, { type: "turn-skipped" })).toBe(debating);
  });

  it("won't start a seventh turn", () => {
    const done = finishedDebate();
    expect(done.turnIndex).toBe(DEBATE_TURNS);
    expect(workshopReducer(done, { type: "turn-started" })).toBe(done);
  });
});

describe("heckles and cheers", () => {
  it("queues them and adds them to the transcript before the next turn", () => {
    const afterOne = playTurn(debating);
    const crowd = reduce(
      [
        { type: "heckled", text: "  More puns!  " },
        { type: "cheered", elf: "jinx" },
        { type: "cheered", elf: "jinx" },
        { type: "cheered", elf: "holly" },
      ],
      afterOne,
    );
    expect(crowd.pendingHeckles).toEqual(["More puns!"]);
    expect(crowd.tally).toEqual({ bolt: 0, holly: 1, jinx: 2 });
    expect(crowd.transcript).toHaveLength(1);

    const next = workshopReducer(crowd, { type: "turn-started" });
    expect(next.transcript.slice(1)).toEqual([
      { kind: "heckle", text: "More puns!" },
      { kind: "cheers", tally: { bolt: 0, holly: 1, jinx: 2 } },
    ]);
    expect(next.pendingHeckles).toEqual([]);
    expect(elfTurnRequest(next)?.transcript).toEqual(next.transcript);
  });

  it("only writes a cheers entry when the tally changed", () => {
    const cheered = reduce([{ type: "cheered", elf: "bolt" }], debating);
    const first = playTurn(cheered);
    const second = playTurn(first);
    const cheers = second.transcript.filter((entry) => entry.kind === "cheers");
    expect(cheers).toHaveLength(1);
  });

  it("ignores blank heckles and trims long ones", () => {
    const blank = workshopReducer(debating, { type: "heckled", text: "   " });
    expect(blank).toBe(debating);
    const long = workshopReducer(debating, {
      type: "heckled",
      text: "a".repeat(HECKLE_MAX + 20),
    });
    expect(long.pendingHeckles[0]).toHaveLength(HECKLE_MAX);
  });

  it("caps heckles waiting between turns", () => {
    const actions: WorkshopAction[] = Array.from(
      { length: MAX_PENDING_HECKLES + 2 },
      (_, index) => ({ type: "heckled", text: `heckle ${index}` }),
    );
    expect(reduce(actions, debating).pendingHeckles).toHaveLength(
      MAX_PENDING_HECKLES,
    );
  });

  it("ignores the crowd outside the debate", () => {
    expect(workshopReducer(ready, { type: "heckled", text: "hi" })).toBe(ready);
    expect(workshopReducer(ready, { type: "cheered", elf: "bolt" })).toBe(
      ready,
    );
  });

  it("flushes the crowd once more before Santa", () => {
    const done = reduce(
      [
        { type: "heckled", text: "Pick the feeder!" },
        { type: "cheered", elf: "holly" },
      ],
      finishedDebate(),
    );
    const judging = workshopReducer(done, { type: "judging-started" });
    expect(judging.transcript.slice(-2)).toEqual([
      { kind: "heckle", text: "Pick the feeder!" },
      { kind: "cheers", tally: { bolt: 0, holly: 1, jinx: 0 } },
    ]);
    expect(santaRequest(judging)?.transcript).toEqual(judging.transcript);
  });

  it("keeps the transcript within TRANSCRIPT_MAX however many retries", () => {
    let state = debating;
    for (let turn = 0; turn < DEBATE_TURNS; turn++) {
      for (let attempt = 0; attempt < 10; attempt++) {
        state = reduce(
          [
            { type: "heckled", text: "one" },
            { type: "heckled", text: "two" },
            { type: "heckled", text: "three" },
            { type: "cheered", elf: "jinx" },
            { type: "turn-started" },
            { type: "turn-failed", message: "x" },
          ],
          state,
        );
      }
      state = workshopReducer(state, { type: "turn-started" });
      state = workshopReducer(state, {
        type: "turn-completed",
        entry: entryFor(state),
      });
    }
    state = reduce(
      [
        { type: "heckled", text: "last" },
        { type: "cheered", elf: "bolt" },
        { type: "judging-started" },
      ],
      state,
    );
    expect(state.transcript.length).toBeLessThanOrEqual(TRANSCRIPT_MAX);
    expect(elfTurns(state.transcript)).toHaveLength(DEBATE_TURNS);
    expect(state.transcript.at(-1)).toEqual({
      kind: "cheers",
      tally: state.tally,
    });
    expect(TranscriptSchema.safeParse(state.transcript).success).toBe(true);
  });
});

describe("verdict", () => {
  it("goes debating -> judging -> verdict once all turns are done", () => {
    expect(workshopReducer(debating, { type: "judging-started" })).toBe(
      debating,
    );
    const judging = workshopReducer(finishedDebate(), {
      type: "judging-started",
    });
    expect(judging.phase).toBe("judging");
    const done = workshopReducer(judging, { type: "verdict-loaded", verdict });
    expect(done).toMatchObject({ phase: "verdict", verdict });
  });

  it("goes to error when Santa fails, and retry goes back to judging", () => {
    const failed = reduce(
      [{ type: "judging-started" }, { type: "verdict-failed", message: "no" }],
      finishedDebate(),
    );
    expect(failed).toMatchObject({
      phase: "error",
      error: { step: "verdict", message: "no" },
    });
    const retried = workshopReducer(failed, { type: "judging-started" });
    expect(retried.phase).toBe("judging");
    expect(retried.error).toBeUndefined();
    expect(retried.transcript).toEqual(failed.transcript);
  });

  it("ignores verdict answers outside judging", () => {
    expect(workshopReducer(debating, { type: "verdict-loaded", verdict })).toBe(
      debating,
    );
    expect(
      workshopReducer(debating, { type: "verdict-failed", message: "" }),
    ).toBe(debating);
  });

  it("won't retry judging from an ideas error", () => {
    const failed = reduce([
      { type: "ideas-requested", recipient: walt, exclude: [] },
      { type: "ideas-failed", message: "boom" },
    ]);
    expect(workshopReducer(failed, { type: "judging-started" })).toBe(failed);
  });

  it("asks again from the verdict with the shown gifts excluded", () => {
    const done = reduce(
      [{ type: "judging-started" }, { type: "verdict-loaded", verdict }],
      finishedDebate(),
    );
    const exclude = nextExclude(done);
    expect(exclude).toEqual(gifts.map((gift) => gift.name));
    const again = workshopReducer(done, {
      type: "ideas-requested",
      recipient: walt,
      exclude,
    });
    expect(again).toMatchObject({ phase: "ideas-loading", gifts: [] });
    expect(again.transcript).toEqual([]);
    expect(again.verdict).toBeUndefined();
  });

  it("keeps only the newest names in exclude", () => {
    const old = Array.from(
      { length: EXCLUDE_MAX },
      (_, index) => `Old ${index}`,
    );
    const exclude = nextExclude({ ...ready, exclude: old });
    expect(exclude).toHaveLength(EXCLUDE_MAX);
    expect(exclude.slice(-gifts.length)).toEqual(
      gifts.map((gift) => gift.name),
    );
  });
});

describe("reset", () => {
  it("goes back to idle from anywhere", () => {
    for (const state of [ready, debating, finishedDebate()]) {
      expect(workshopReducer(state, { type: "reset" })).toBe(
        initialWorkshopState,
      );
    }
  });
});

describe("selectors", () => {
  it("shapes DebateStageProps for a streaming turn", () => {
    const started = reduce(
      [{ type: "turn-started" }, { type: "turn-progress", text: "Hi" }],
      debating,
    );
    const retry = () => {};
    expect(selectDebateStageProps(started, retry)).toEqual({
      gifts,
      transcript: [],
      moods: { bolt: "neutral", holly: "neutral", jinx: "neutral" },
      activeElf: "bolt",
      streamingText: "Hi",
    });
  });

  it("offers retry only on a failed turn", () => {
    const failed = reduce(
      [{ type: "turn-started" }, { type: "turn-failed", message: "x" }],
      debating,
    );
    const retry = () => {};
    expect(selectDebateStageProps(failed, retry).onRetryTurn).toBe(retry);
    expect(selectDebateStageProps(debating, retry)).not.toHaveProperty(
      "activeElf",
    );
  });

  it("lists each elf under the gift it backs now", () => {
    const done = finishedDebate();
    const champions = selectChampionsByGift(done);
    for (const elf of ["bolt", "holly", "jinx"] as const) {
      const giftId = previousChampion(done, elf)!;
      expect(champions[giftId]).toContain(elf);
    }
    expect(selectIdeaCardsProps(done)).toEqual({
      gifts,
      championsByGift: champions,
    });
  });

  it("shapes SantaRevealProps only on the verdict", () => {
    const judging = workshopReducer(finishedDebate(), {
      type: "judging-started",
    });
    expect(selectSantaRevealProps(judging)).toBeUndefined();
    const done = workshopReducer(judging, { type: "verdict-loaded", verdict });
    expect(selectSantaRevealProps(done)).toEqual({
      verdict,
      pick: gifts.find((gift) => gift.id === verdict.pickGiftId),
      recipient: walt,
    });
  });

  it("falls back to the best-supported gift if the pick is unknown", () => {
    const done = reduce(
      [
        { type: "judging-started" },
        {
          type: "verdict-loaded",
          verdict: { ...verdict, pickGiftId: "made-up" },
        },
      ],
      finishedDebate(),
    );
    expect(gifts).toContain(selectPick(done));
  });
});

describe("santa interruption", () => {
  it("adds a santa line to the record while debating", () => {
    const next = workshopReducer(debating, {
      type: "santa-interrupted",
      text: "Order!",
    });
    expect(next.transcript.at(-1)).toEqual({ kind: "santa", text: "Order!" });
  });

  it("ignores it outside the debate", () => {
    const next = workshopReducer(ready, {
      type: "santa-interrupted",
      text: "Order!",
    });
    expect(next).toBe(ready);
  });
});
