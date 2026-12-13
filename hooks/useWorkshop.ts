"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { errorMessage, useDebate, type WorkshopStore } from "@/hooks/useDebate";
import { isRetryable, type DataSource } from "@/lib/data-source/types";
import type {
  DebateStageProps,
  IdeaCardsProps,
  SantaRevealProps,
  TurnStatus,
} from "@/lib/props";
import type {
  CheersTally,
  ElfId,
  IdeasRequest,
  Recipient,
} from "@/lib/schemas";
import {
  canHeckle,
  canRequestIdeas,
  ideasRequest,
  initialWorkshopState,
  nextExclude,
  selectDebateStageProps,
  selectIdeaCardsProps,
  selectSantaRevealProps,
  workshopReducer,
  type WorkshopAction,
  type WorkshopError,
  type WorkshopPhase,
  type WorkshopState,
} from "@/lib/workshop-machine";

/**
 * The whole gift-finding session: intake, ideas, the debate and Santa's
 * verdict. The UI renders what this returns and calls its actions. The props
 * objects pass straight into the matching components.
 */

export type Workshop = {
  state: WorkshopState;
  phase: WorkshopPhase;
  error?: WorkshopError;
  tally: CheersTally;
  turnStatus?: TurnStatus;
  canHeckle: boolean;

  ideaCardsProps: IdeaCardsProps;
  debateStageProps: DebateStageProps;
  /** Set once Santa has ruled. Add your own onDone. */
  santaRevealProps?: Omit<SantaRevealProps, "onDone">;

  /** Asks for ideas for a new recipient. */
  submit: (recipient: Recipient) => void;
  /** Asks for fresh ideas, leaving out every gift shown so far. */
  askAgain: () => void;
  startDebate: () => void;
  heckle: (text: string) => boolean;
  cheer: (elf: ElfId) => void;
  retryTurn: () => void;
  skipTurn: () => void;
  /** Re-runs whichever step failed. */
  retry: () => void;
  /** Stops everything in flight and goes back to idle. */
  reset: () => void;
};

/** One automatic retry, unless it was our bad request or a cancel. */
async function withOneRetry<T>(
  attempt: () => Promise<T>,
  signal: AbortSignal,
): Promise<T> {
  try {
    return await attempt();
  } catch (error) {
    if (signal.aborted || !isRetryable(error)) throw error;
    return attempt();
  }
}

export function useWorkshop(source: DataSource): Workshop {
  const [state, setState] = useState(initialWorkshopState);
  // The latest state, readable from async work without waiting for a render.
  const stateRef = useRef(state);
  const sourceRef = useRef(source);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    sourceRef.current = source;
  }, [source]);

  useEffect(
    () => () => {
      controllerRef.current?.abort();
      controllerRef.current = null;
    },
    [],
  );

  const store = useMemo<WorkshopStore>(
    () => ({
      getState: () => stateRef.current,
      dispatch: (action: WorkshopAction) => {
        const next = workshopReducer(stateRef.current, action);
        if (next === stateRef.current) return;
        stateRef.current = next;
        setState(next);
      },
      getSource: () => sourceRef.current,
      getSignal: () => {
        controllerRef.current ??= new AbortController();
        return controllerRef.current.signal;
      },
    }),
    [],
  );

  const debate = useDebate(store);

  const loadIdeas = useCallback(
    async (recipient: Recipient, exclude: string[]) => {
      if (!canRequestIdeas(store.getState())) return;
      store.dispatch({ type: "ideas-requested", recipient, exclude });
      const signal = store.getSignal();
      const request: IdeasRequest | undefined = ideasRequest(store.getState());
      if (!request) return;
      try {
        const { gifts } = await withOneRetry(
          () => store.getSource().getIdeas(request, signal),
          signal,
        );
        if (!signal.aborted) store.dispatch({ type: "ideas-loaded", gifts });
      } catch (error) {
        if (!signal.aborted) {
          store.dispatch({
            type: "ideas-failed",
            message: errorMessage(error),
          });
        }
      }
    },
    [store],
  );

  const submit = useCallback(
    (recipient: Recipient) => void loadIdeas(recipient, []),
    [loadIdeas],
  );

  const askAgain = useCallback(() => {
    const current = store.getState();
    if (!current.recipient || current.gifts.length === 0) return;
    void loadIdeas(current.recipient, nextExclude(current));
  }, [loadIdeas, store]);

  const { retryVerdict } = debate;
  const retry = useCallback(() => {
    const { phase, error, recipient, exclude } = store.getState();
    if (phase !== "error") return;
    if (error?.step === "verdict") retryVerdict();
    else if (recipient) void loadIdeas(recipient, exclude);
  }, [loadIdeas, retryVerdict, store]);

  const reset = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    store.dispatch({ type: "reset" });
  }, [store]);

  const { retryTurn } = debate;
  const derived = useMemo(
    () => ({
      ideaCardsProps: selectIdeaCardsProps(state),
      debateStageProps: selectDebateStageProps(state, retryTurn),
      santaRevealProps: selectSantaRevealProps(state),
    }),
    [state, retryTurn],
  );

  return {
    state,
    phase: state.phase,
    error: state.error,
    tally: state.tally,
    turnStatus: state.turn?.status,
    canHeckle: canHeckle(state),
    ...derived,
    submit,
    askAgain,
    startDebate: debate.startDebate,
    heckle: debate.heckle,
    cheer: debate.cheer,
    retryTurn: debate.retryTurn,
    skipTurn: debate.skipTurn,
    retry,
    reset,
  };
}
