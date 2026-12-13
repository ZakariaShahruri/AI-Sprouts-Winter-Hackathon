import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { createFixtureSource } from "@/lib/data-source/fixture";
import { DataSourceError, type DataSource } from "@/lib/data-source/types";
import { FIXTURES } from "@/lib/fixtures/registry";
import { getPreset } from "@/lib/presets";
import type { ElfTurnRequest, IdeasRequest, SantaRequest } from "@/lib/schemas";

import { useWorkshop } from "./useWorkshop";

vi.mock("@/lib/flags", async (original) => {
  const real = await original<typeof import("@/lib/flags")>();
  return { flags: { ...real.flags, budgetAudit: false } };
});

const walt = getPreset("walt").recipient;
const fixture = FIXTURES.walt;

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => (resolve = done));
  return { promise, resolve };
}

/** The fixture source, with spies, and the first elf turn held until released. */
function heldSource() {
  const base = createFixtureSource({ chunkSize: 8 });
  const firstTurn = deferred();
  const turnRequests: ElfTurnRequest[] = [];
  const source: DataSource = {
    kind: "fixture",
    getIdeas: vi.fn((request: IdeasRequest, signal?: AbortSignal) =>
      base.getIdeas(request, signal),
    ),
    getVerdict: vi.fn((request: SantaRequest, signal?: AbortSignal) =>
      base.getVerdict(request, signal),
    ),
    async *streamElfTurn(request, signal) {
      turnRequests.push(request);
      const chunks = base.streamElfTurn(request, signal);
      if (turnRequests.length === 1) {
        let first = true;
        for await (const chunk of chunks) {
          yield chunk;
          if (first) {
            first = false;
            await firstTurn.promise;
          }
        }
        return;
      }
      yield* chunks;
    },
  };
  return { source, turnRequests, releaseFirstTurn: firstTurn.resolve };
}

describe("useWorkshop with the fixture source", () => {
  it("runs Walt from idle to verdict with a heckle and two cheers, then asks again", async () => {
    const { source, turnRequests, releaseFirstTurn } = heldSource();
    const { result } = renderHook(() => useWorkshop(source));
    expect(result.current.phase).toBe("idle");

    act(() => result.current.submit(walt));
    expect(result.current.phase).toBe("ideas-loading");
    await waitFor(() => expect(result.current.phase).toBe("ideas-ready"));
    expect(result.current.ideaCardsProps.gifts).toEqual(fixture.ideas);

    act(() => result.current.startDebate());
    await waitFor(() =>
      expect(result.current.debateStageProps.streamingText).not.toBe(""),
    );
    expect(result.current.debateStageProps.activeElf).toBe("bolt");
    expect(result.current.turnStatus).toBe("streaming");

    act(() => {
      expect(result.current.heckle("Will nobody think of the puns?")).toBe(
        true,
      );
      result.current.cheer("jinx");
      result.current.cheer("holly");
    });
    expect(result.current.tally).toEqual({ bolt: 0, holly: 1, jinx: 1 });
    act(() => releaseFirstTurn());

    await waitFor(() => expect(result.current.phase).toBe("verdict"), {
      timeout: 3000,
    });

    // Six turns, in order, and the crowd lands before turn two.
    expect(turnRequests.map(({ elf, round }) => `${elf}${round}`)).toEqual([
      "bolt1",
      "holly1",
      "jinx1",
      "bolt2",
      "jinx2",
      "holly2",
    ]);
    expect(turnRequests[0]!.transcript).toEqual([]);
    expect(turnRequests[1]!.transcript.slice(1)).toEqual([
      { kind: "heckle", text: "Will nobody think of the puns?" },
      { kind: "cheers", tally: { bolt: 0, holly: 1, jinx: 1 } },
    ]);

    const { transcript, moods } = result.current.debateStageProps;
    expect(transcript.filter((entry) => entry.kind === "elf")).toHaveLength(6);
    expect(transcript).toHaveLength(8);
    expect(moods.holly).toBe("triumphant");
    expect(result.current.debateStageProps.activeElf).toBeUndefined();

    const santaCall = vi.mocked(source.getVerdict).mock.calls[0]![0];
    expect(santaCall.transcript).toEqual(transcript);

    expect(result.current.santaRevealProps).toEqual({
      verdict: fixture.verdict,
      pick: fixture.ideas.find((gift) => gift.id === "walt-camera-feeder"),
      recipient: walt,
    });
    expect(
      result.current.ideaCardsProps.championsByGift?.["walt-camera-feeder"],
    ).toEqual(["jinx"]);

    act(() => result.current.askAgain());
    expect(result.current.phase).toBe("ideas-loading");
    const askAgainRequest = vi.mocked(source.getIdeas).mock.calls[1]![0];
    expect(askAgainRequest).toEqual({
      recipient: walt,
      exclude: fixture.ideas.map((gift) => gift.name),
    });
    await waitFor(() => expect(result.current.phase).toBe("ideas-ready"));
    expect(result.current.debateStageProps.transcript).toEqual([]);
  });
});

function stubSource(overrides: Partial<DataSource>): DataSource {
  const base = createFixtureSource();
  return { ...base, ...overrides };
}

describe("useWorkshop errors", () => {
  it("retries ideas once, then shows an error, and retry asks again", async () => {
    const getIdeas = vi
      .fn<DataSource["getIdeas"]>()
      .mockRejectedValue(new DataSourceError("http", "502", { status: 502 }));
    const { result } = renderHook(() => useWorkshop(stubSource({ getIdeas })));

    act(() => result.current.submit(walt));
    await waitFor(() => expect(result.current.phase).toBe("error"));
    expect(getIdeas).toHaveBeenCalledTimes(2);
    expect(result.current.error).toEqual({ step: "ideas", message: "502" });

    getIdeas.mockResolvedValue({ gifts: fixture.ideas });
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.phase).toBe("ideas-ready"));
    expect(getIdeas).toHaveBeenCalledTimes(3);
  });

  it("doesn't retry a bad request", async () => {
    const getIdeas = vi
      .fn<DataSource["getIdeas"]>()
      .mockRejectedValue(new DataSourceError("http", "400", { status: 400 }));
    const { result } = renderHook(() => useWorkshop(stubSource({ getIdeas })));
    act(() => result.current.submit(walt));
    await waitFor(() => expect(result.current.phase).toBe("error"));
    expect(getIdeas).toHaveBeenCalledTimes(1);
  });

  it("shows a Santa failure as an error, and retry asks Santa again", async () => {
    const getVerdict = vi
      .fn<DataSource["getVerdict"]>()
      .mockRejectedValueOnce(new Error("Santa is napping"))
      .mockResolvedValue({ verdict: fixture.verdict });
    const { result } = renderHook(() =>
      useWorkshop(stubSource({ getVerdict })),
    );

    act(() => result.current.submit(walt));
    await waitFor(() => expect(result.current.phase).toBe("ideas-ready"));
    act(() => result.current.startDebate());
    await waitFor(() => expect(result.current.phase).toBe("error"), {
      timeout: 3000,
    });
    expect(result.current.error).toEqual({
      step: "verdict",
      message: "Santa is napping",
    });

    act(() => result.current.retry());
    await waitFor(() => expect(result.current.phase).toBe("verdict"));
    expect(getVerdict).toHaveBeenCalledTimes(2);
    expect(result.current.debateStageProps.transcript).toHaveLength(6);
  });
});

/** A source whose elf stream sends one chunk, then waits for an abort. */
function hangingSource() {
  const seen: { signal?: AbortSignal; finished: boolean } = { finished: false };
  const source = stubSource({
    async *streamElfTurn(_request, signal) {
      seen.signal = signal;
      try {
        yield "Let's be sensible.";
        await new Promise<void>((resolve) =>
          signal?.addEventListener("abort", () => resolve()),
        );
        yield " This should never show.";
      } finally {
        seen.finished = true;
      }
    },
    getVerdict: vi.fn<DataSource["getVerdict"]>(),
  });
  return { source, seen };
}

async function startHangingDebate(source: DataSource) {
  const hook = renderHook(() => useWorkshop(source));
  act(() => hook.result.current.submit(walt));
  await waitFor(() => expect(hook.result.current.phase).toBe("ideas-ready"));
  act(() => hook.result.current.startDebate());
  await waitFor(() =>
    expect(hook.result.current.debateStageProps.streamingText).toBe(
      "Let's be sensible.",
    ),
  );
  return hook;
}

describe("useWorkshop aborts", () => {
  it("reset mid-stream stops the stream and goes back to idle", async () => {
    const { source, seen } = hangingSource();
    const { result } = await startHangingDebate(source);

    act(() => result.current.reset());
    expect(result.current.phase).toBe("idle");
    expect(seen.signal?.aborted).toBe(true);
    await waitFor(() => expect(seen.finished).toBe(true));

    expect(result.current.state).toMatchObject({
      phase: "idle",
      transcript: [],
    });
    expect(result.current.debateStageProps.streamingText).toBeUndefined();
    expect(source.getVerdict).not.toHaveBeenCalled();
  });

  it("can start a new session after a reset", async () => {
    const { source } = hangingSource();
    const { result } = await startHangingDebate(source);
    act(() => result.current.reset());
    act(() => result.current.submit(walt));
    await waitFor(() => expect(result.current.phase).toBe("ideas-ready"));
  });

  it("unmount mid-stream aborts the stream", async () => {
    const { source, seen } = hangingSource();
    const { unmount } = await startHangingDebate(source);
    unmount();
    expect(seen.signal?.aborted).toBe(true);
    await waitFor(() => expect(seen.finished).toBe(true));
    expect(source.getVerdict).not.toHaveBeenCalled();
  });
});
