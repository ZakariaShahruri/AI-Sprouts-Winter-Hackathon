"use client";

import { useState, type ReactNode } from "react";

import { DebateStage } from "@/components/debate/DebateStage";
import { SantaDeliberation } from "@/components/judging/SantaDeliberation";
import { SantaReveal } from "@/components/verdict/SantaReveal";
import { SoundToggle } from "@/components/verdict/SoundToggle";
import type { ElfMoods } from "@/lib/props";
import { waltFixture } from "@/lib/fixtures/walt";
import {
  ELF_IDS,
  NEUTRAL_MOOD,
  type CheersTally,
  type ElfId,
  type TranscriptEntry,
  type Verdict,
} from "@/lib/schemas";

// Every state of the hearing and the judgment, driven by the Walt fixture.

const { recipient, ideas, transcript, verdict } = waltFixture;

const PICK = ideas.find((gift) => gift.id === verdict.pickGiftId) ?? ideas[0]!;

/** Each elf's latest mood in the record, or neutral. */
export function moodsFrom(entries: readonly TranscriptEntry[]): ElfMoods {
  const moods = Object.fromEntries(
    ELF_IDS.map((elf) => [elf, NEUTRAL_MOOD]),
  ) as ElfMoods;
  for (const entry of entries) {
    if (entry.kind === "elf") moods[entry.elf] = entry.mood;
  }
  return moods;
}

function elfText(index: number): string {
  const entry = transcript[index];
  return entry?.kind === "elf" ? entry.text : "";
}

/** Bolt has spoken; Holly is halfway through her first line. */
const MID_STREAM = {
  transcript: transcript.slice(0, 1),
  activeElf: "holly" as ElfId,
  streamingText: elfText(1).slice(0, 96),
};

/** Three turns and a heckle in, Bolt's reply drops out. */
const FAILED = {
  transcript: transcript.slice(0, 4),
  activeElf: "bolt" as ElfId,
  streamingText: elfText(4).slice(0, 40),
};

const FIXTURE_TALLY: CheersTally = transcript.reduce<CheersTally>(
  (tally, entry) => (entry.kind === "cheers" ? entry.tally : tally),
  { bolt: 0, holly: 0, jinx: 0 },
);

const VERDICT_NO_NOTE: Verdict = { ...verdict };
delete VERDICT_NO_NOTE.crowdNote;

function LabState({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section data-state={id} className="grid gap-6 py-12">
      <h2 className="border-b border-brass pb-2 font-display text-title-2 text-surface-paper">
        {title}
      </h2>
      {children}
    </section>
  );
}

function FailedTurn() {
  const [retried, setRetried] = useState(false);
  return (
    <DebateStage
      gifts={ideas}
      transcript={FAILED.transcript}
      moods={moodsFrom(FAILED.transcript)}
      activeElf={FAILED.activeElf}
      streamingText={retried ? "" : FAILED.streamingText}
      onRetryTurn={retried ? undefined : () => setRetried(true)}
      recipient={recipient}
    />
  );
}

function FinishedDebate() {
  const [entries, setEntries] = useState<TranscriptEntry[]>(transcript);
  const [tally, setTally] = useState<CheersTally>(FIXTURE_TALLY);
  return (
    <DebateStage
      gifts={ideas}
      transcript={entries}
      moods={moodsFrom(entries)}
      recipient={recipient}
      tally={tally}
      onCheer={(elf) =>
        setTally((current) => ({ ...current, [elf]: current[elf] + 1 }))
      }
      onHeckle={(text) =>
        setEntries((current) => [...current, { kind: "heckle", text }])
      }
    />
  );
}

function RevealDemo() {
  const [run, setRun] = useState(0);
  const [doneCount, setDoneCount] = useState(0);
  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          className="nameplate cursor-pointer px-6 py-2 hover:bg-brass-bright"
          onClick={() => setRun((current) => current + 1)}
        >
          Replay reveal
        </button>
        <SoundToggle />
        <p className="text-body text-surface-paper" data-reveal-done>
          Reveals finished: {doneCount}
        </p>
      </div>
      <SantaReveal
        key={run}
        verdict={verdict}
        pick={PICK}
        recipient={recipient}
        onDone={() => setDoneCount((count) => count + 1)}
      />
    </>
  );
}

export function StageLab() {
  return (
    <>
      <LabState id="deliberation" title="Santa deliberates">
        <SantaDeliberation />
      </LabState>
      <LabState id="reveal" title="The reveal, on replay">
        <RevealDemo />
      </LabState>
      <LabState id="mid-stream" title="Mid-stream: Holly has the floor">
        <DebateStage
          gifts={ideas}
          transcript={MID_STREAM.transcript}
          moods={moodsFrom(MID_STREAM.transcript)}
          activeElf={MID_STREAM.activeElf}
          streamingText={MID_STREAM.streamingText}
          recipient={recipient}
        />
      </LabState>
      <LabState id="failed" title="A failed turn">
        <FailedTurn />
      </LabState>
      <LabState id="finished" title="The debate is finished">
        <FinishedDebate />
      </LabState>
      <LabState id="verdict" title="The verdict for Walt">
        <SantaReveal verdict={verdict} pick={PICK} recipient={recipient} />
      </LabState>
      <LabState id="verdict-no-note" title="The verdict with no crowd note">
        <SantaReveal
          verdict={VERDICT_NO_NOTE}
          pick={PICK}
          recipient={recipient}
        />
      </LabState>
    </>
  );
}
