"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

import { ChatBubble } from "@/components/debate/ChatBubble";
import { CheerButtons } from "@/components/debate/CheerButtons";
import { copy } from "@/lib/copy";
import { ElfBench, STAGE_ROW_CLASS } from "@/components/debate/ElfBench";
import { plateStyle } from "@/components/debate/elfStyles";
import { HeckleBar } from "@/components/debate/HeckleBar";
import { SantaInterruption } from "@/components/debate/SantaInterruption";
import { HeckleBubble } from "@/components/debate/HeckleBubble";
import {
  isReadingWait,
  isTurnSkipped,
  subscribeReadingWait,
} from "@/components/debate/readingWait";
import { NextButton } from "@/components/debate/NextButton";
import {
  canStepBack,
  getReviewIndex,
  subscribeReview,
} from "@/components/debate/reviewCursor";
import { SpeakerTitle } from "@/components/debate/SpeakerTitle";
import { useTypewriter } from "@/components/debate/useTypewriter";
import { formatPrice } from "@/lib/budget";
import type { DebateStageProps } from "@/lib/props";
import {
  ELF_IDS,
  type CheersTally,
  type ElfId,
  type Gift,
  type Recipient,
  type TranscriptEntry,
} from "@/lib/schemas";

/**
 * Extras the page can pass on top of DebateStageProps. All optional, so the
 * engine's debateStageProps spread straight in.
 */
export type DebateStageExtras = {
  /** Named in the court bar. */
  recipient?: Pick<Recipient, "name" | "budget">;
  /** Live cheer counts. Falls back to the last cheers entry in the record. */
  tally?: CheersTally;
  /** Shows the applaud buttons. */
  onCheer?: (elf: ElfId) => void;
  /** Shows the "Address the court" bar. */
  onHeckle?: (text: string) => void;
  /** Disables the applaud buttons and the heckle bar. */
  controlsDisabled?: boolean;
};

const NO_CHEERS: CheersTally = { bolt: 0, holly: 0, jinx: 0 };

function lastTally(transcript: readonly TranscriptEntry[]): CheersTally {
  for (let index = transcript.length - 1; index >= 0; index -= 1) {
    const entry = transcript[index];
    if (entry?.kind === "cheers") return entry.tally;
  }
  return NO_CHEERS;
}

function giftName(gifts: readonly Gift[], id: string): string | undefined {
  return gifts.find((gift) => gift.id === id)?.name;
}

function CourtBar({ recipient }: Pick<DebateStageExtras, "recipient">) {
  return (
    <header
      className="surface-bench flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3"
      style={plateStyle("santa")}
    >
      <p className="nameplate">{copy.court.presiding}</p>
      {recipient && (
        <p className="font-display text-lede text-surface-paper italic">
          {copy.court.inRe} {recipient.name}, {copy.court.budget}{" "}
          <span className="numerals font-body">
            {formatPrice(recipient.budget)}
          </span>
        </p>
      )}
    </header>
  );
}

type RecordProps = Pick<
  DebateStageProps,
  "gifts" | "transcript" | "activeElf" | "streamingText" | "onRetryTurn"
>;

/** The finished entries, numbered as the clerk enters them. */
function RecordEntries({
  gifts,
  transcript,
  typing,
  reviewIndex,
}: Pick<RecordProps, "gifts" | "transcript"> & {
  typing?: TypingLine;
  reviewIndex: number | null;
}) {
  let line = 0;
  return transcript.map((entry, index) => {
    if (entry.kind === "cheers") return null;
    line += 1;
    if (entry.kind === "heckle") {
      return <HeckleBubble key={index} entry={entry} line={line} />;
    }
    if (entry.kind === "santa") {
      return <SantaInterruption key={index} text={entry.text} line={line} />;
    }
    return (
      <ChatBubble
        key={index}
        elf={entry.elf}
        text={typing?.index === index ? typing.text : entry.text}
        status="done"
        mood={entry.mood}
        championName={giftName(gifts, entry.championGiftId)}
        line={line}
        reviewed={reviewIndex === index}
      />
    );
  });
}

function countLines(transcript: readonly TranscriptEntry[]): number {
  return transcript.filter((entry) => entry.kind !== "cheers").length;
}

/** The turn being typed out: in the record (index) or still streaming. */
type TypingLine = {
  index?: number;
  text: string;
  /** The elf whose typed text is still catching up after the stream ended. */
  catchingUp?: ElfId;
};

function lastElfIndex(transcript: readonly TranscriptEntry[]): number {
  return transcript.findLastIndex((entry) => entry.kind === "elf");
}

function useReadingWait(): boolean {
  return useSyncExternalStore(subscribeReadingWait, isReadingWait, () => false);
}

function useTurnSkipped(): boolean {
  return useSyncExternalStore(subscribeReadingWait, isTurnSkipped, () => false);
}

/**
 * Types the current turn at reading pace. It keeps typing after the turn is
 * entered in the record, until the debate moves on.
 */
function useTypingLine(
  transcript: readonly TranscriptEntry[],
  activeElf: ElfId | undefined,
  streamingText: string,
  waiting: boolean,
  skipped: boolean,
): TypingLine {
  const index = activeElf ? undefined : lastElfIndex(transcript);
  const entry = index === undefined ? undefined : transcript[index];
  const target = entry?.kind === "elf" ? entry.text : streamingText;
  // The line number stays the same as the turn moves into the record.
  const key = activeElf
    ? countLines(transcript) + 1
    : countLines(transcript.slice(0, (index ?? 0) + 1));
  // "Next" shows everything that has arrived at once.
  const animate = (activeElf !== undefined || waiting) && !skipped;
  const text = useTypewriter(target, key, animate);
  const catchingUp =
    entry?.kind === "elf" && text.length < entry.text.length
      ? entry.elf
      : undefined;
  return { index, text, catchingUp };
}

/** The elf who has the floor: streaming, still typing, or in the reading wait. */
function floorElf(
  transcript: readonly TranscriptEntry[],
  activeElf: ElfId | undefined,
  typing: TypingLine,
  waiting: boolean,
): ElfId | undefined {
  if (activeElf ?? typing.catchingUp) return activeElf ?? typing.catchingUp;
  if (!waiting) return undefined;
  const last = transcript[lastElfIndex(transcript)];
  return last?.kind === "elf" ? last.elf : undefined;
}

/**
 * The official record on ruled paper. Finished entries sit in a polite live
 * region; the entry being typed sits outside it, so screen readers hear each
 * turn once it is done rather than chunk by chunk.
 */
function OfficialRecord({
  gifts,
  transcript,
  activeElf,
  streamingText = "",
  onRetryTurn,
  typing,
  reviewIndex,
}: RecordProps & { typing: TypingLine; reviewIndex: number | null }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const failed = onRetryTurn !== undefined;

  useEffect(() => {
    const box = scrollRef.current;
    if (!box) return;
    // "Back" scrolls to the reviewed entry; otherwise follow the newest line.
    const reviewed = box.querySelector<HTMLElement>("[data-reviewed]");
    if (reviewed) {
      box.scrollTop = reviewed.offsetTop - box.clientHeight / 3;
    } else {
      box.scrollTop = box.scrollHeight;
    }
  }, [transcript.length, typing.text, activeElf, failed, reviewIndex]);

  return (
    <div
      ref={scrollRef}
      role="region"
      aria-label={copy.court.recordLabel}
      tabIndex={0}
      className="surface-ledger max-h-[32rem] overflow-y-auto bg-local text-body lg:max-h-[40rem] lg:text-record"
      data-record
    >
      <p className="caps leading-(--spacing-line) text-margin">
        {copy.court.recordHead}
      </p>
      <ol aria-live="polite" aria-relevant="additions">
        <RecordEntries
          gifts={gifts}
          transcript={transcript}
          typing={activeElf ? undefined : typing}
          reviewIndex={reviewIndex}
        />
      </ol>
      {activeElf && (
        <ol aria-busy={!failed} data-active-turn>
          <ChatBubble
            elf={activeElf}
            text={failed ? streamingText : typing.text}
            status={failed ? "failed" : "streaming"}
            onRetry={onRetryTurn}
            line={countLines(transcript) + 1}
          />
        </ol>
      )}
    </div>
  );
}

/**
 * The hearing: the court bar, the three counsel on their benches, and the
 * debate typed onto the official record.
 */
export function DebateStage({
  gifts,
  transcript,
  moods,
  activeElf,
  streamingText,
  onRetryTurn,
  recipient,
  tally,
  onCheer,
  onHeckle,
  controlsDisabled = false,
}: DebateStageProps & DebateStageExtras) {
  const cheers = tally ?? lastTally(transcript);
  const failed = onRetryTurn !== undefined;
  const waiting = useReadingWait();
  const skipped = useTurnSkipped();
  const typing = useTypingLine(
    transcript,
    activeElf,
    streamingText ?? "",
    waiting,
    skipped,
  );
  const reviewIndex = useSyncExternalStore(
    subscribeReview,
    getReviewIndex,
    () => null,
  );
  const reviewed = reviewIndex === null ? undefined : transcript[reviewIndex];
  const reviewedElf = reviewed?.kind === "elf" ? reviewed.elf : undefined;
  // An elf keeps speaking until the typewriter has caught up with the stream.
  // While "Back" reviews the record, the reviewed elf has the floor.
  const speakingElf = reviewedElf ?? activeElf ?? typing.catchingUp;
  const floor = failed
    ? undefined
    : (reviewedElf ?? floorElf(transcript, activeElf, typing, waiting));
  const streaming = activeElf !== undefined;
  return (
    <section className="grid gap-6" aria-label={copy.court.recordHead}>
      <CourtBar recipient={recipient} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,24rem)_1fr]">
        <div className="grid content-start gap-4">
          <ul className={STAGE_ROW_CLASS}>
            {ELF_IDS.map((elf) => (
              <ElfBench
                key={elf}
                elf={elf}
                mood={moods[elf]}
                cheers={cheers[elf]}
                speaking={speakingElf === elf && !failed}
              />
            ))}
          </ul>
          <SpeakerTitle elf={floor} />
          {onCheer && (
            <CheerButtons
              tally={cheers}
              disabled={controlsDisabled}
              onCheer={onCheer}
            />
          )}
        </div>
        <div className="grid content-start gap-6">
          <OfficialRecord
            gifts={gifts}
            transcript={transcript}
            activeElf={activeElf}
            streamingText={streamingText}
            onRetryTurn={onRetryTurn}
            typing={typing}
            reviewIndex={reviewIndex}
          />
          <NextButton
            visible={floor !== undefined}
            transcript={transcript}
            canBack={canStepBack(transcript, streaming)}
            streaming={streaming}
          />
          {onHeckle && (
            <HeckleBar disabled={controlsDisabled} onHeckle={onHeckle} />
          )}
        </div>
      </div>
    </section>
  );
}
