import { fallbackPick } from "@/lib/budget";
import type {
  DebateStageProps,
  ElfMoods,
  IdeaCardsProps,
  SantaRevealProps,
  TurnStatus,
} from "@/lib/props";
import {
  CHEERS_MAX,
  DEBATE_ROUNDS,
  ELF_IDS,
  EXCLUDE_MAX,
  HECKLE_MAX,
  NEUTRAL_MOOD,
  TRANSCRIPT_MAX,
  type CheersTally,
  type DebateRound,
  type ElfEntry,
  type ElfId,
  type ElfTurnRequest,
  type Gift,
  type IdeasRequest,
  type Recipient,
  type SantaRequest,
  type TranscriptEntry,
  type Verdict,
} from "@/lib/schemas";

/**
 * The workshop session as a pure reducer: intake, ideas, a six-turn debate
 * with heckles and cheers, then Santa's verdict. The hooks run the async work
 * and feed the results in as actions. Actions that don't fit the current
 * phase are ignored, so a late answer can never knock the session off course.
 */

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

export type WorkshopPhase =
  | "idle"
  | "ideas-loading"
  | "ideas-ready"
  | "debating"
  | "judging"
  | "verdict"
  | "error";

export type ActiveTurn = {
  elf: ElfId;
  round: DebateRound;
  /** What has streamed so far, safe to show. */
  text: string;
  status: Exclude<TurnStatus, "done">;
};

export type WorkshopError = {
  /** Which step failed, so retry knows what to run again. */
  step: "ideas" | "verdict";
  message: string;
};

export type WorkshopState = {
  phase: WorkshopPhase;
  recipient?: Recipient;
  gifts: Gift[];
  /** Gift names already suggested, sent as `exclude` on "ask again". */
  exclude: string[];
  transcript: TranscriptEntry[];
  moods: ElfMoods;
  /** The next turn to run, 0 to DEBATE_TURNS. */
  turnIndex: number;
  turn?: ActiveTurn;
  /** Heckles waiting to go into the transcript before the next turn. */
  pendingHeckles: string[];
  /** Running cheers count. */
  tally: CheersTally;
  /** The tally as last written to the transcript. */
  flushedTally: CheersTally;
  verdict?: Verdict;
  error?: WorkshopError;
};

/** Bolt, Holly, Jinx in each round. */
/**
 * Round 1 goes Bolt, Holly, Jinx. Round 2 goes Bolt, Jinx, Holly, so Holly
 * closes the debate. The recorded fixtures follow this order too.
 */
const ROUND_ORDER: Record<DebateRound, readonly ElfId[]> = {
  1: ["bolt", "holly", "jinx"],
  2: ["bolt", "jinx", "holly"],
};
export const DEBATE_ORDER: readonly { elf: ElfId; round: DebateRound }[] =
  DEBATE_ROUNDS.flatMap((round) =>
    ROUND_ORDER[round].map((elf) => ({ elf, round })),
  );
export const DEBATE_TURNS = DEBATE_ORDER.length;

/** Heckles that can wait between two turns. */
export const MAX_PENDING_HECKLES = 3;

const NO_CHEERS: CheersTally = { bolt: 0, holly: 0, jinx: 0 };
const NEUTRAL_MOODS: ElfMoods = {
  bolt: NEUTRAL_MOOD,
  holly: NEUTRAL_MOOD,
  jinx: NEUTRAL_MOOD,
};

export const initialWorkshopState: WorkshopState = {
  phase: "idle",
  gifts: [],
  exclude: [],
  transcript: [],
  moods: NEUTRAL_MOODS,
  turnIndex: 0,
  pendingHeckles: [],
  tally: NO_CHEERS,
  flushedTally: NO_CHEERS,
};

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

export type WorkshopAction =
  | { type: "ideas-requested"; recipient: Recipient; exclude: string[] }
  | { type: "ideas-loaded"; gifts: Gift[] }
  | { type: "ideas-failed"; message: string }
  | { type: "debate-started" }
  | { type: "turn-started" }
  | { type: "turn-progress"; text: string }
  | { type: "turn-completed"; entry: ElfEntry }
  | { type: "turn-failed"; message: string }
  | { type: "turn-skipped" }
  | { type: "heckled"; text: string }
  | { type: "santa-interrupted"; text: string }
  | { type: "cheered"; elf: ElfId }
  | { type: "judging-started" }
  | { type: "verdict-loaded"; verdict: Verdict }
  | { type: "verdict-failed"; message: string }
  | { type: "reset" };

// ---------------------------------------------------------------------------
// Reducer
// ---------------------------------------------------------------------------

export function workshopReducer(
  state: WorkshopState,
  action: WorkshopAction,
): WorkshopState {
  switch (action.type) {
    case "ideas-requested":
      if (!canRequestIdeas(state)) return state;
      return {
        ...initialWorkshopState,
        phase: "ideas-loading",
        recipient: action.recipient,
        exclude: action.exclude,
      };

    case "ideas-loaded":
      if (state.phase !== "ideas-loading") return state;
      return { ...state, phase: "ideas-ready", gifts: action.gifts };

    case "ideas-failed":
      if (state.phase !== "ideas-loading") return state;
      return {
        ...state,
        phase: "error",
        error: { step: "ideas", message: action.message },
      };

    case "debate-started":
      if (state.phase !== "ideas-ready") return state;
      return {
        ...state,
        phase: "debating",
        transcript: [],
        moods: NEUTRAL_MOODS,
        turnIndex: 0,
        turn: undefined,
        pendingHeckles: [],
        tally: NO_CHEERS,
        flushedTally: NO_CHEERS,
      };

    case "turn-started": {
      if (!canStartTurn(state)) return state;
      const next = DEBATE_ORDER[state.turnIndex]!;
      return {
        ...flushCrowd(state),
        turn: { ...next, text: "", status: "streaming" },
      };
    }

    case "turn-progress":
      if (!isStreaming(state)) return state;
      return { ...state, turn: { ...state.turn!, text: action.text } };

    case "turn-completed": {
      if (!isStreaming(state) || action.entry.elf !== state.turn!.elf) {
        return state;
      }
      return {
        ...state,
        transcript: [...state.transcript, action.entry],
        moods: { ...state.moods, [action.entry.elf]: action.entry.mood },
        turnIndex: state.turnIndex + 1,
        turn: undefined,
      };
    }

    case "turn-failed":
      if (!isStreaming(state)) return state;
      return { ...state, turn: { ...state.turn!, status: "failed" } };

    case "turn-skipped":
      if (state.phase !== "debating" || state.turn?.status !== "failed") {
        return state;
      }
      return { ...state, turnIndex: state.turnIndex + 1, turn: undefined };

    case "santa-interrupted": {
      if (state.phase !== "debating") return state;
      if (state.transcript.length >= TRANSCRIPT_MAX - 8) return state;
      return {
        ...state,
        transcript: [...state.transcript, { kind: "santa", text: action.text }],
      };
    }

    case "heckled": {
      const text = action.text.trim().slice(0, HECKLE_MAX).trim();
      if (!canHeckle(state) || !text) return state;
      return { ...state, pendingHeckles: [...state.pendingHeckles, text] };
    }

    case "cheered": {
      if (state.phase !== "debating") return state;
      const count = Math.min(state.tally[action.elf] + 1, CHEERS_MAX);
      return { ...state, tally: { ...state.tally, [action.elf]: count } };
    }

    case "judging-started":
      if (state.phase === "error" && state.error?.step === "verdict") {
        return { ...state, phase: "judging", error: undefined };
      }
      if (!debateFinished(state)) return state;
      return { ...flushCrowd(state), phase: "judging" };

    case "verdict-loaded":
      if (state.phase !== "judging") return state;
      return { ...state, phase: "verdict", verdict: action.verdict };

    case "verdict-failed":
      if (state.phase !== "judging") return state;
      return {
        ...state,
        phase: "error",
        error: { step: "verdict", message: action.message },
      };

    case "reset":
      return initialWorkshopState;
  }
}

// ---------------------------------------------------------------------------
// Guards
// ---------------------------------------------------------------------------

export function canRequestIdeas(state: WorkshopState): boolean {
  return ["idle", "ideas-ready", "verdict", "error"].includes(state.phase);
}

export function canStartTurn(state: WorkshopState): boolean {
  return (
    state.phase === "debating" &&
    state.turnIndex < DEBATE_TURNS &&
    state.turn?.status !== "streaming"
  );
}

export function canHeckle(state: WorkshopState): boolean {
  return (
    state.phase === "debating" &&
    state.pendingHeckles.length < MAX_PENDING_HECKLES
  );
}

export function debateFinished(state: WorkshopState): boolean {
  return (
    state.phase === "debating" &&
    state.turnIndex >= DEBATE_TURNS &&
    state.turn === undefined
  );
}

function isStreaming(state: WorkshopState): boolean {
  return state.phase === "debating" && state.turn?.status === "streaming";
}

function sameTally(a: CheersTally, b: CheersTally): boolean {
  return ELF_IDS.every((elf) => a[elf] === b[elf]);
}

/**
 * Moves queued heckles, then the cheers tally if it changed, into the
 * transcript. Always leaves room under TRANSCRIPT_MAX for the elf turns still
 * to come and one last cheers entry; heckles that don't fit are dropped, and
 * cheers that don't fit wait for the next flush (the tally is a running count).
 */
export function flushCrowd(state: WorkshopState): WorkshopState {
  const turnsAhead = DEBATE_TURNS - state.turnIndex;
  const reserved = turnsAhead > 0 ? turnsAhead + 1 : 0;
  let room = TRANSCRIPT_MAX - state.transcript.length - reserved;

  const cheersChanged = !sameTally(state.tally, state.flushedTally);
  const heckleRoom = Math.max(0, room - (cheersChanged ? 1 : 0));
  const heckles: TranscriptEntry[] = state.pendingHeckles
    .slice(0, heckleRoom)
    .map((text) => ({ kind: "heckle", text }));
  room -= heckles.length;
  const cheers: TranscriptEntry[] =
    cheersChanged && room > 0 ? [{ kind: "cheers", tally: state.tally }] : [];

  return {
    ...state,
    transcript: [...state.transcript, ...heckles, ...cheers],
    pendingHeckles: [],
    flushedTally: cheers.length > 0 ? state.tally : state.flushedTally,
  };
}

/** Adds the current gift names to the exclude list, keeping the newest. */
export function nextExclude(state: WorkshopState): string[] {
  const names = [...state.exclude, ...state.gifts.map((gift) => gift.name)];
  const unique = [...new Set(names)];
  return unique.slice(-EXCLUDE_MAX);
}

// ---------------------------------------------------------------------------
// Requests
// ---------------------------------------------------------------------------

export function ideasRequest(state: WorkshopState): IdeasRequest | undefined {
  if (!state.recipient) return undefined;
  return {
    recipient: state.recipient,
    ...(state.exclude.length > 0 ? { exclude: state.exclude } : {}),
  };
}

/** The request for the active turn. The transcript already holds the crowd. */
export function elfTurnRequest(
  state: WorkshopState,
): ElfTurnRequest | undefined {
  if (!state.recipient || !state.turn) return undefined;
  return {
    elf: state.turn.elf,
    round: state.turn.round,
    recipient: state.recipient,
    gifts: state.gifts,
    transcript: state.transcript,
  };
}

export function santaRequest(state: WorkshopState): SantaRequest | undefined {
  if (!state.recipient) return undefined;
  return {
    recipient: state.recipient,
    gifts: state.gifts,
    transcript: state.transcript,
  };
}

/** The gift an elf last backed, used to guess a champion when meta is lost. */
export function previousChampion(
  state: WorkshopState,
  elf: ElfId,
): string | undefined {
  return latestChampions(state.transcript).get(elf);
}

// ---------------------------------------------------------------------------
// Selectors: shaped to pass straight into the components
// ---------------------------------------------------------------------------

function latestChampions(
  transcript: readonly TranscriptEntry[],
): Map<ElfId, string> {
  const champions = new Map<ElfId, string>();
  for (const entry of transcript) {
    if (entry.kind === "elf") champions.set(entry.elf, entry.championGiftId);
  }
  return champions;
}

/** Which elves currently back each gift. */
export function selectChampionsByGift(
  state: WorkshopState,
): Partial<Record<string, ElfId[]>> {
  const byGift: Partial<Record<string, ElfId[]>> = {};
  for (const [elf, giftId] of latestChampions(state.transcript)) {
    (byGift[giftId] ??= []).push(elf);
  }
  return byGift;
}

export function selectIdeaCardsProps(state: WorkshopState): IdeaCardsProps {
  return {
    gifts: state.gifts,
    championsByGift: selectChampionsByGift(state),
  };
}

export function selectDebateStageProps(
  state: WorkshopState,
  onRetryTurn?: () => void,
): DebateStageProps {
  const failed = state.turn?.status === "failed";
  return {
    gifts: state.gifts,
    transcript: state.transcript,
    moods: state.moods,
    ...(state.turn
      ? { activeElf: state.turn.elf, streamingText: state.turn.text }
      : {}),
    ...(failed && onRetryTurn ? { onRetryTurn } : {}),
  };
}

/** Santa's pick, or the best-supported gift if the pick isn't in the list. */
export function selectPick(state: WorkshopState): Gift | undefined {
  if (!state.verdict) return undefined;
  const { pickGiftId } = state.verdict;
  return (
    state.gifts.find((gift) => gift.id === pickGiftId) ??
    fallbackPick(
      state.gifts,
      state.transcript,
      state.recipient?.budget ?? Infinity,
    ) ??
    state.gifts[0]
  );
}

export function selectSantaRevealProps(
  state: WorkshopState,
): Omit<SantaRevealProps, "onDone"> | undefined {
  const pick = selectPick(state);
  if (state.phase !== "verdict" || !state.verdict || !pick || !state.recipient)
    return undefined;
  return { verdict: state.verdict, pick, recipient: state.recipient };
}

export function selectTurnStatus(state: WorkshopState): TurnStatus | undefined {
  return state.turn?.status;
}
