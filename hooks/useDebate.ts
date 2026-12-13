"use client";

import { useCallback, useMemo, useRef } from "react";

import { resetTurnSkip, waitForReading } from "@/components/debate/readingWait";
import {
  exitReview,
  isReviewing,
  whenLive,
} from "@/components/debate/reviewCursor";
import { alreadyAudited, auditLine, isExtravagant } from "@/lib/budget-audit";
import type { DataSource } from "@/lib/data-source/types";
import { flags } from "@/lib/flags";
import { remainingTurnMs, typingMs } from "@/lib/pacing";
import type { ElfId, Gift } from "@/lib/schemas";
import { createElfStreamSplitter } from "@/lib/stream";
import {
  canHeckle,
  canStartTurn,
  debateFinished,
  elfTurnRequest,
  previousChampion,
  santaRequest,
  type WorkshopAction,
  type WorkshopState,
} from "@/lib/workshop-machine";

/**
 * Runs the debate: six elf turns in order, then Santa's verdict. The state
 * lives in useWorkshop; this hook only drives it through the store.
 */

/** How the hooks read and change the shared workshop state. */
export type WorkshopStore = {
  getState: () => WorkshopState;
  dispatch: (action: WorkshopAction) => void;
  getSource: () => DataSource;
  /** The signal for the current session. Aborted on reset and unmount. */
  getSignal: () => AbortSignal;
};

export type DebateControls = {
  startDebate: () => void;
  /** Re-runs a failed turn. The rest of the debate is kept. */
  retryTurn: () => void;
  /** Gives up on a failed turn and carries on without it. */
  skipTurn: () => void;
  /** Asks Santa again after a failed verdict. */
  retryVerdict: () => void;
  /** Queues a heckle for the next turn. False if it wasn't accepted. */
  heckle: (text: string) => boolean;
  cheer: (elf: ElfId) => void;
};

/**
 * Waits after a finished turn until people have read it and the voice is
 * done. Injected so tests run instantly. Must resolve promptly on abort.
 */
export type AfterTurn = (
  turn: { text: string; startedAt: number },
  signal: AbortSignal,
) => Promise<void>;

export const waitForTurnToLand: AfterTurn = ({ text, startedAt }, signal) =>
  waitForReading(remainingTurnMs(text.length, startedAt, Date.now()), signal);

export type DebateOptions = { afterTurn?: AfterTurn };

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong";
}

export function useDebate(
  store: WorkshopStore,
  { afterTurn = waitForTurnToLand }: DebateOptions = {},
): DebateControls {
  // The session signal whose debate loop is running, so a loop never runs twice.
  const runningFor = useRef<AbortSignal | null>(null);

  const send = useCallback(
    (signal: AbortSignal, action: WorkshopAction) => {
      if (!signal.aborted) store.dispatch(action);
    },
    [store],
  );

  /** Santa interrupts once per debate if a champion is too pricey. Never throws. */
  const auditBudget = useCallback(
    (signal: AbortSignal, gifts: readonly Gift[]) => {
      if (!flags.budgetAudit) return;
      try {
        const state = store.getState();
        const last = state.transcript.at(-1);
        if (last?.kind !== "elf" || alreadyAudited(state.transcript)) return;
        const gift = gifts.find((item) => item.id === last.championGiftId);
        if (!isExtravagant(gift, state.recipient?.budget ?? Infinity)) return;
        send(signal, {
          type: "santa-interrupted",
          text: auditLine(state.turnIndex),
        });
      } catch {
        // The audit is a bonus; the debate carries on regardless.
      }
    },
    [send, store],
  );

  const runTurn = useCallback(
    async (signal: AbortSignal) => {
      // "Next" applies to one turn only.
      resetTurnSkip();
      send(signal, { type: "turn-started" });
      const startedAt = Date.now();
      const state = store.getState();
      const request = elfTurnRequest(state);
      if (signal.aborted || !request || state.turn?.status !== "streaming") {
        return;
      }

      const { elf } = request;
      const splitter = createElfStreamSplitter({
        elf,
        gifts: request.gifts,
        previousChampionId: previousChampion(state, elf),
      });
      let spoken = "";
      try {
        let shown = "";
        for await (const chunk of store
          .getSource()
          .streamElfTurn(request, signal)) {
          if (signal.aborted) return;
          const text = splitter.push(chunk);
          if (text !== shown) {
            shown = text;
            send(signal, { type: "turn-progress", text });
          }
        }
        const { text, meta } = splitter.finish();
        if (!text) throw new Error("The elf had nothing to say");
        spoken = text;
        send(signal, {
          type: "turn-completed",
          entry: { kind: "elf", elf, text, ...meta },
        });
      } catch (error) {
        send(signal, { type: "turn-failed", message: errorMessage(error) });
        return;
      }
      auditBudget(signal, request.gifts);
      // The next turn, or Santa, waits until this one has landed.
      if (!signal.aborted) await afterTurn({ text: spoken, startedAt }, signal);
      // Review mode ("Back") holds the debate. Coming back to live, the
      // turn gets its closing beat and voice again before the next starts.
      while (await whenLive(signal)) {
        if (signal.aborted) return;
        const typed = Date.now() - typingMs(spoken.length);
        await afterTurn({ text: spoken, startedAt: typed }, signal);
      }
    },
    [afterTurn, auditBudget, send, store],
  );

  const judge = useCallback(
    async (signal: AbortSignal) => {
      const request = santaRequest(store.getState());
      if (!request) return;
      try {
        const { verdict } = await store.getSource().getVerdict(request, signal);
        send(signal, { type: "verdict-loaded", verdict });
      } catch (error) {
        send(signal, { type: "verdict-failed", message: errorMessage(error) });
      }
    },
    [send, store],
  );

  /** Runs turns until the debate ends, a turn fails, or the session stops. */
  const run = useCallback(
    async ({ retrying = false } = {}) => {
      const signal = store.getSignal();
      if (runningFor.current === signal) return;
      runningFor.current = signal;
      signal.addEventListener("abort", resetTurnSkip, { once: true });
      signal.addEventListener("abort", exitReview, { once: true });
      let allowFailed = retrying;
      try {
        while (!signal.aborted) {
          // Nothing new starts while "Back" reviews the record.
          if (isReviewing() && (await whenLive(signal))) continue;
          const state = store.getState();
          if (state.phase === "judging") {
            await judge(signal);
            return;
          }
          if (debateFinished(state)) {
            send(signal, { type: "judging-started" });
            continue;
          }
          if (state.turn?.status === "failed" && !allowFailed) return;
          if (!canStartTurn(state)) return;
          allowFailed = false;
          await runTurn(signal);
        }
      } finally {
        signal.removeEventListener("abort", resetTurnSkip);
        signal.removeEventListener("abort", exitReview);
        resetTurnSkip();
        if (runningFor.current === signal) runningFor.current = null;
      }
    },
    [judge, runTurn, send, store],
  );

  const startDebate = useCallback(() => {
    if (store.getState().phase !== "ideas-ready") return;
    store.dispatch({ type: "debate-started" });
    void run();
  }, [run, store]);

  const retryTurn = useCallback(() => {
    if (store.getState().turn?.status !== "failed") return;
    void run({ retrying: true });
  }, [run, store]);

  const skipTurn = useCallback(() => {
    if (store.getState().turn?.status !== "failed") return;
    store.dispatch({ type: "turn-skipped" });
    void run();
  }, [run, store]);

  const retryVerdict = useCallback(() => {
    const { phase, error } = store.getState();
    if (phase !== "error" || error?.step !== "verdict") return;
    store.dispatch({ type: "judging-started" });
    void run();
  }, [run, store]);

  const heckle = useCallback(
    (text: string) => {
      const before = store.getState();
      if (!canHeckle(before)) return false;
      store.dispatch({ type: "heckled", text });
      return store.getState() !== before;
    },
    [store],
  );

  const cheer = useCallback(
    (elf: ElfId) => store.dispatch({ type: "cheered", elf }),
    [store],
  );

  return useMemo(
    () => ({ startDebate, retryTurn, skipTurn, retryVerdict, heckle, cheer }),
    [startDebate, retryTurn, skipTurn, retryVerdict, heckle, cheer],
  );
}
