import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { createFixtureSource } from "@/lib/data-source/fixture";
import type { DataSource } from "@/lib/data-source/types";
import { FIXTURES } from "@/lib/fixtures/registry";
import { getPreset } from "@/lib/presets";
import { META_DELIMITER } from "@/lib/schemas";
import {
  initialWorkshopState,
  workshopReducer,
  type WorkshopAction,
  type WorkshopState,
} from "@/lib/workshop-machine";

import { useDebate, type AfterTurn, type WorkshopStore } from "./useDebate";

const walt = getPreset("walt").recipient;
const fixture = FIXTURES.walt;

const ideasReady: WorkshopState = [
  { type: "ideas-requested", recipient: walt, exclude: [] },
  { type: "ideas-loaded", gifts: fixture.ideas },
].reduce(
  (state, action) => workshopReducer(state, action as WorkshopAction),
  initialWorkshopState,
);

/** A plain store over the reducer, with every dispatch recorded. */
function testStore(source: DataSource) {
  let state = ideasReady;
  const controller = new AbortController();
  const dispatched: WorkshopAction[] = [];
  const store: WorkshopStore = {
    getState: () => state,
    dispatch: (action) => {
      dispatched.push(action);
      state = workshopReducer(state, action);
    },
    getSource: () => source,
    getSignal: () => controller.signal,
  };
  return { store, controller, dispatched, getState: () => state };
}

/** Fails the given turn once, with some text sent first. */
function flakySource(failTurn: number): DataSource {
  const base = createFixtureSource({ chunkSize: 20 });
  let calls = 0;
  return {
    ...base,
    async *streamElfTurn(request, signal) {
      calls += 1;
      if (calls === failTurn + 1) {
        yield "Half a thought";
        throw new Error("stream cut");
      }
      yield* base.streamElfTurn(request, signal);
    },
  };
}

describe("useDebate", () => {
  it("stops at a failed turn, keeps its text, and retries it", async () => {
    const { store, getState } = testStore(flakySource(1));
    const { result } = renderHook(() => useDebate(store));

    act(() => result.current.startDebate());
    await waitFor(() => expect(getState().turn?.status).toBe("failed"));
    expect(getState().turn).toMatchObject({
      elf: "holly",
      text: "Half a thought",
    });
    expect(getState().transcript).toHaveLength(1);

    act(() => result.current.retryTurn());
    await waitFor(() => expect(getState().phase).toBe("verdict"));
    expect(getState().transcript).toHaveLength(6);
  });

  it("can skip a failed turn and finish without it", async () => {
    const { store, getState } = testStore(flakySource(5));
    const { result } = renderHook(() => useDebate(store));

    act(() => result.current.startDebate());
    await waitFor(() => expect(getState().turn?.status).toBe("failed"));
    act(() => result.current.skipTurn());
    await waitFor(() => expect(getState().phase).toBe("verdict"));
    expect(getState().transcript).toHaveLength(5);
  });

  it("fails a turn that streams no text", async () => {
    const source: DataSource = {
      ...createFixtureSource(),
      async *streamElfTurn() {
        yield `${META_DELIMITER}{"mood":"smug","championGiftId":"walt-journal"}`;
      },
    };
    const { store, getState } = testStore(source);
    const { result } = renderHook(() => useDebate(store));
    act(() => result.current.startDebate());
    await waitFor(() => expect(getState().turn?.status).toBe("failed"));
  });

  it("uses a neutral mood when the trailer is missing", async () => {
    const source: DataSource = {
      ...createFixtureSource(),
      async *streamElfTurn() {
        yield "The Winter Birding Journal, obviously.";
      },
    };
    const { store, getState } = testStore(source);
    const { result } = renderHook(() => useDebate(store));
    act(() => result.current.startDebate());
    await waitFor(() => expect(getState().phase).toBe("verdict"));
    expect(getState().transcript[0]).toEqual({
      kind: "elf",
      elf: "bolt",
      text: "The Winter Birding Journal, obviously.",
      mood: "neutral",
      championGiftId: "walt-journal",
    });
  });

  it("ignores retry, skip and heckles before the debate", async () => {
    const { store, dispatched } = testStore(createFixtureSource());
    const { result } = renderHook(() => useDebate(store));
    act(() => {
      result.current.retryTurn();
      result.current.skipTurn();
      result.current.retryVerdict();
    });
    expect(dispatched).toEqual([]);
    expect(result.current.heckle("too early")).toBe(false);
  });

  it("dispatches nothing once the session is aborted", async () => {
    let releaseChunk!: () => void;
    const source: DataSource = {
      ...createFixtureSource(),
      getVerdict: vi.fn<DataSource["getVerdict"]>(),
      // Misbehaves on purpose: keeps going after the abort.
      async *streamElfTurn() {
        yield "First words";
        await new Promise<void>((resolve) => (releaseChunk = resolve));
        yield " and more";
      },
    };
    const { store, controller, dispatched } = testStore(source);
    const { result } = renderHook(() => useDebate(store));

    act(() => result.current.startDebate());
    await waitFor(() =>
      expect(dispatched.at(-1)).toEqual({
        type: "turn-progress",
        text: "First words",
      }),
    );
    const count = dispatched.length;

    controller.abort();
    releaseChunk();
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(dispatched).toHaveLength(count);
    expect(source.getVerdict).not.toHaveBeenCalled();
  });

  describe("pacing", () => {
    /** An afterTurn the test releases by hand, one turn at a time. */
    function heldTurns() {
      const waits: { text: string; release: () => void }[] = [];
      const afterTurn: AfterTurn = ({ text }, signal) =>
        new Promise<void>((resolve) => {
          waits.push({ text, release: resolve });
          signal.addEventListener("abort", () => resolve(), { once: true });
        });
      return { waits, afterTurn };
    }

    it("starts the next turn only once the last one has landed", async () => {
      const { store, getState } = testStore(createFixtureSource());
      const { waits, afterTurn } = heldTurns();
      const { result } = renderHook(() => useDebate(store, { afterTurn }));

      act(() => result.current.startDebate());
      await waitFor(() => expect(waits).toHaveLength(1));
      expect(getState().transcript).toHaveLength(1);
      const [first] = getState().transcript;
      expect(first?.kind === "elf" && first.text).toBe(waits[0]?.text);
      expect(getState().turn?.status).not.toBe("streaming");

      act(() => waits[0]?.release());
      await waitFor(() => expect(waits).toHaveLength(2));
      expect(getState().transcript).toHaveLength(2);
    });

    it("keeps Santa waiting until the last turn has landed", async () => {
      const source = createFixtureSource();
      const getVerdict = vi.spyOn(source, "getVerdict");
      const { store, getState } = testStore(source);
      const { waits, afterTurn } = heldTurns();
      const { result } = renderHook(() => useDebate(store, { afterTurn }));

      act(() => result.current.startDebate());
      for (let turn = 1; turn <= 6; turn += 1) {
        await waitFor(() => expect(waits).toHaveLength(turn));
        if (turn < 6) act(() => waits[turn - 1]?.release());
      }
      expect(getState().phase).toBe("debating");
      expect(getVerdict).not.toHaveBeenCalled();

      act(() => waits[5]?.release());
      await waitFor(() => expect(getState().phase).toBe("verdict"));
    });

    it("stops at once when the session is aborted mid-wait", async () => {
      const { store, controller, dispatched } = testStore(
        createFixtureSource(),
      );
      const { waits, afterTurn } = heldTurns();
      const { result } = renderHook(() => useDebate(store, { afterTurn }));

      act(() => result.current.startDebate());
      await waitFor(() => expect(waits).toHaveLength(1));
      const count = dispatched.length;
      act(() => controller.abort());
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(dispatched).toHaveLength(count);
      expect(waits).toHaveLength(1);
    });
  });
});
