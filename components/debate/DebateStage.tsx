"use client";

import { useEffect, useRef } from "react";

import { ChatBubble } from "@/components/debate/ChatBubble";
import { CheerButtons } from "@/components/debate/CheerButtons";
import { courtCopy } from "@/components/debate/courtCopy";
import { ElfBench } from "@/components/debate/ElfBench";
import { plateStyle } from "@/components/debate/elfStyles";
import { HeckleBar } from "@/components/debate/HeckleBar";
import { HeckleBubble } from "@/components/debate/HeckleBubble";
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
      <p className="nameplate">{courtCopy.presiding}</p>
      {recipient && (
        <p className="font-display text-lede text-surface-paper italic">
          {courtCopy.inRe} {recipient.name}, {courtCopy.budget}{" "}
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
}: Pick<RecordProps, "gifts" | "transcript">) {
  let line = 0;
  return transcript.map((entry, index) => {
    if (entry.kind === "cheers") return null;
    line += 1;
    if (entry.kind === "heckle") {
      return <HeckleBubble key={index} entry={entry} line={line} />;
    }
    return (
      <ChatBubble
        key={index}
        elf={entry.elf}
        text={entry.text}
        status="done"
        mood={entry.mood}
        championName={giftName(gifts, entry.championGiftId)}
        line={line}
      />
    );
  });
}

function countLines(transcript: readonly TranscriptEntry[]): number {
  return transcript.filter((entry) => entry.kind !== "cheers").length;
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
}: RecordProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const failed = onRetryTurn !== undefined;

  useEffect(() => {
    const box = scrollRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [transcript.length, streamingText, activeElf, failed]);

  return (
    <div
      ref={scrollRef}
      role="region"
      aria-label={courtCopy.recordLabel}
      tabIndex={0}
      className="surface-ledger max-h-[32rem] overflow-y-auto bg-local text-body lg:max-h-[40rem] lg:text-record"
      data-record
    >
      <p className="caps leading-(--spacing-line) text-margin">
        {courtCopy.recordHead}
      </p>
      <ol aria-live="polite" aria-relevant="additions">
        <RecordEntries gifts={gifts} transcript={transcript} />
      </ol>
      {activeElf && (
        <ol aria-busy={!failed} data-active-turn>
          <ChatBubble
            elf={activeElf}
            text={streamingText}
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
  return (
    <section className="grid gap-6" aria-label={courtCopy.recordHead}>
      <CourtBar recipient={recipient} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,24rem)_1fr]">
        <div className="grid content-start gap-4">
          <ul className="grid grid-cols-3 gap-2 lg:grid-cols-1 lg:gap-4">
            {ELF_IDS.map((elf) => (
              <ElfBench
                key={elf}
                elf={elf}
                mood={moods[elf]}
                cheers={cheers[elf]}
                speaking={activeElf === elf && !failed}
              />
            ))}
          </ul>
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
          />
          {onHeckle && (
            <HeckleBar disabled={controlsDisabled} onHeckle={onHeckle} />
          )}
        </div>
      </div>
    </section>
  );
}
