"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { DebateStage } from "@/components/debate/DebateStage";
import { IdeaCards } from "@/components/ideas/IdeaCards";
import { IdeaCardsSkeleton } from "@/components/ideas/IdeaCardsSkeleton";
import { SantaDeliberation } from "@/components/judging/SantaDeliberation";
import { NiceListPanel } from "@/components/list/NiceListPanel";
import { useLiveGallery } from "@/hooks/useLiveGallery";
import { useReplayGallery } from "@/hooks/useReplayGallery";
import { GiftTagDownload } from "@/components/verdict/GiftTagDownload";
import { judgmentCopy } from "@/components/verdict/judgmentCopy";
import { SaveToNiceList } from "@/components/verdict/SaveToNiceList";
import { SantaReveal } from "@/components/verdict/SantaReveal";
import { ShareLinkButton } from "@/components/verdict/ShareLinkButton";
import { SharedVerdict } from "@/components/verdict/SharedVerdict";
import { SoundToggle } from "@/components/verdict/SoundToggle";
import {
  ReadAloudToggle,
  useReadAloudOn,
} from "@/components/workshop/ReadAloudToggle";
import { useReadAloud } from "@/hooks/useReadAloud";
import { PresetChips } from "@/components/workshop/PresetChips";
import { RecipientForm } from "@/components/workshop/RecipientForm";
import { GalleryJoin } from "@/components/gallery/GalleryJoin";
import { RivalryLine } from "@/components/rivalry/RivalryLine";
import { Snow } from "@/components/workshop/Snow";
import { InterviewPanel } from "@/components/interview/InterviewPanel";
import { useInterview } from "@/hooks/useInterview";
import { useWorkshop } from "@/hooks/useWorkshop";
import { copy } from "@/lib/copy";
import { createFixtureSource } from "@/lib/data-source/fixture";
import { createLiveSource } from "@/lib/data-source/live";
import { flags } from "@/lib/flags";
import { recordWins, winnersOf } from "@/lib/rivalry";
import type { DataSource } from "@/lib/data-source/types";
import { PRESETS, type Preset } from "@/lib/presets";
import type { Recipient } from "@/lib/schemas";

/**
 * The whole app on one page: the petition, the exhibits, the hearing and the
 * judgment. Every section renders what useWorkshop returns.
 *
 * Replay mode plays the recorded debates through the same UI. It is on when
 * NEXT_PUBLIC_FORCE_DEMO_MODE is "1", when the URL has ?replay=1, or after
 * the user picks "Watch a recorded debate" from an error.
 */

const BUTTON =
  "nameplate cursor-pointer justify-self-start px-6 py-2 hover:bg-brass-bright disabled:cursor-not-allowed disabled:opacity-70";
const QUIET_BUTTON =
  "cursor-pointer justify-self-start border border-brass-bright px-6 py-2 text-label text-brass-bright caps hover:bg-surface-bench";

const FORCED_REPLAY = process.env.NEXT_PUBLIC_FORCE_DEMO_MODE === "1";

function replaySource(): DataSource {
  return createFixtureSource({
    chunkSize: 4,
    chunkDelayMs: 35,
    responseDelayMs: 900,
  });
}

const noSubscribe = () => () => {};
const urlAsksForReplay = () =>
  new URLSearchParams(window.location.search).get("replay") === "1";

function useReplayMode(): [boolean, () => void] {
  const fromUrl = useSyncExternalStore(
    noSubscribe,
    urlAsksForReplay,
    () => false,
  );
  const [chosen, setChosen] = useState(false);
  return [FORCED_REPLAY || fromUrl || chosen, () => setChosen(true)];
}

function Section({
  id,
  children,
  label,
}: {
  id: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-label={label}
      className="grid scroll-mt-6 gap-8 py-10"
    >
      {children}
    </section>
  );
}

function StatusLine({ children }: { children: ReactNode }) {
  return (
    <p
      role="status"
      className="justify-self-start bg-surface-paper px-6 py-3 font-display text-lede text-ink italic shadow-lamp-sm"
    >
      {children}
    </p>
  );
}

function ErrorPanel({
  message,
  onRetry,
  onReplay,
  onReset,
}: {
  message: string;
  onRetry: () => void;
  onReplay?: () => void;
  onReset: () => void;
}) {
  return (
    <div
      role="alert"
      className="grid gap-4 bg-surface-paper p-6 text-body text-ink shadow-lamp"
    >
      <p>{message}</p>
      <div className="flex flex-wrap gap-4">
        <button type="button" className={BUTTON} onClick={onRetry}>
          {copy.errors.retry}
        </button>
        {onReplay ? (
          <button
            type="button"
            className="cursor-pointer border border-ink px-6 py-2 text-label caps hover:bg-surface-wood/10"
            onClick={onReplay}
          >
            {copy.errors.useReplay}
          </button>
        ) : null}
        <button
          type="button"
          className="cursor-pointer px-2 py-2 text-label text-ink-muted underline caps"
          onClick={onReset}
        >
          {copy.errors.reset}
        </button>
      </div>
    </div>
  );
}

export function Workshop() {
  const [replay, enableReplay] = useReplayMode();
  const source = useMemo(
    () => (replay ? replaySource() : createLiveSource()),
    [replay],
  );
  const workshop = useWorkshop(source);
  const { phase, error, state } = workshop;
  useReplayGallery(replay, state, workshop.cheer);
  const galleryUrl = useLiveGallery({
    enabled: !replay,
    state,
    heckle: workshop.heckle,
    cheer: workshop.cheer,
  });

  // Read aloud: elf turns as they finish, Santa's reason as soon as it appears.
  const [revealedReason, setRevealedReason] = useState<string>();
  const [spokenReason, setSpokenReason] = useState<string>();
  const verdictReason = workshop.santaRevealProps?.verdict.reason;
  useReadAloud({
    enabled: useReadAloudOn(),
    transcript: state.transcript,
    verdictReason: spokenReason === verdictReason ? verdictReason : undefined,
  });

  // Each finished verdict adds a win for the elves who backed Santa's pick.
  const recordedReason = useRef<string | undefined>(undefined);
  useEffect(() => {
    const verdict = workshop.santaRevealProps?.verdict;
    if (!flags.rivalry || !verdict) return;
    if (revealedReason !== verdict.reason) return;
    if (recordedReason.current === verdict.reason) return;
    recordedReason.current = verdict.reason;
    recordWins(winnersOf(state.transcript, verdict.pickGiftId));
  }, [revealedReason, workshop.santaRevealProps, state.transcript]);

  // The form remounts with a preset's details when one is picked.
  const [formSeed, setFormSeed] = useState<{ key: string; value?: Recipient }>({
    key: "blank",
  });

  // After switching to replay from an error, re-run the failed step on the
  // recorded source (the hook picks the new source up after this render).
  const retryAfterSwitch = useRef(false);
  useEffect(() => {
    if (replay && retryAfterSwitch.current) {
      retryAfterSwitch.current = false;
      workshop.retry();
    }
  }, [replay, workshop]);

  // Bring each new step into view.
  const lastPhase = useRef(phase);
  useEffect(() => {
    if (lastPhase.current === phase) return;
    lastPhase.current = phase;
    const target =
      phase === "ideas-loading" || phase === "ideas-ready"
        ? "exhibits"
        : phase === "debating"
          ? "hearing"
          : phase === "verdict"
            ? "judgment"
            : undefined;
    if (!target) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    document
      .getElementById(target)
      ?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  }, [phase]);

  const busy =
    phase === "ideas-loading" || phase === "debating" || phase === "judging";
  const recipient = state.recipient;
  const gifts = workshop.ideaCardsProps.gifts;
  const debateStarted =
    workshop.debateStageProps.transcript.length > 0 ||
    workshop.debateStageProps.activeElf !== undefined;

  const interview = useInterview(workshop.submit);
  function submitPetition(next: Recipient) {
    if (flags.interview && !replay) void interview.begin(next);
    else workshop.submit(next);
  }

  function pickPreset(preset: Preset) {
    setFormSeed({ key: `${preset.id}-${Date.now()}`, value: preset.recipient });
    workshop.submit(preset.recipient);
  }

  function switchToReplay() {
    retryAfterSwitch.current = true;
    enableReplay();
  }

  const errorMessage =
    error?.step === "verdict"
      ? copy.errors.santaFailed
      : error?.step === "ideas"
        ? copy.errors.ideasFailed
        : copy.errors.generic;

  return (
    <main className="surface-wood min-h-screen px-4 pb-24 sm:px-6">
      <Snow />
      <SharedVerdict />
      <div className="relative mx-auto max-w-6xl">
        <header className="grid gap-3 py-14 text-center">
          <div className="flex flex-wrap justify-end gap-3">
            <ReadAloudToggle />
            <SoundToggle />
          </div>
          <p className="caps text-brass-bright">
            The High Court of the North Pole Workshop
          </p>
          <h1 className="font-display text-title-1 text-surface-paper">
            {copy.app.title}
          </h1>
          <p className="font-display text-lede text-brass-bright italic">
            {copy.app.tagline}
          </p>
        </header>

        {replay ? (
          <p
            role="note"
            className="mb-4 bg-surface-paper px-6 py-3 text-body text-ink shadow-lamp-sm"
          >
            {copy.replay.banner}
          </p>
        ) : null}

        <Section id="petition" label="The petition">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <RecipientForm
              key={formSeed.key}
              initialRecipient={formSeed.value}
              disabled={busy || interview.interviewing}
              onSubmit={submitPetition}
            />
            <PresetChips
              presets={PRESETS}
              disabled={busy}
              onPick={pickPreset}
            />
          </div>
          {interview.interviewing ? (
            <InterviewPanel
              questions={interview.questions}
              onDone={interview.finish}
            />
          ) : null}
        </Section>

        {error?.step === "ideas" ? (
          <ErrorPanel
            message={errorMessage}
            onRetry={workshop.retry}
            onReplay={replay ? undefined : switchToReplay}
            onReset={workshop.reset}
          />
        ) : null}

        {phase !== "idle" && error?.step !== "ideas" ? (
          <Section id="exhibits" label="The exhibits">
            {phase === "ideas-loading" ? (
              <>
                <StatusLine>{copy.loading.ideas}</StatusLine>
                <IdeaCardsSkeleton count={6} />
              </>
            ) : gifts.length > 0 ? (
              <>
                <IdeaCards {...workshop.ideaCardsProps} />
                {phase === "ideas-ready" ? (
                  <div className="flex flex-wrap gap-4">
                    <button
                      type="button"
                      className={BUTTON}
                      onClick={workshop.startDebate}
                    >
                      {copy.ideas.startDebate}
                    </button>
                    <button
                      type="button"
                      className={QUIET_BUTTON}
                      onClick={workshop.askAgain}
                    >
                      {copy.verdict.askAgain}
                    </button>
                  </div>
                ) : null}
              </>
            ) : null}
          </Section>
        ) : null}

        {debateStarted ? (
          <Section id="hearing" label="The hearing">
            {flags.rivalry ? <RivalryLine /> : null}
            {galleryUrl ? <GalleryJoin url={galleryUrl} /> : null}
            <DebateStage
              {...workshop.debateStageProps}
              recipient={recipient}
              tally={workshop.tally}
              onCheer={workshop.cheer}
              onHeckle={(text) => {
                workshop.heckle(text);
              }}
              controlsDisabled={!workshop.canHeckle}
            />
            {workshop.turnStatus === "failed" ? (
              <button
                type="button"
                className={QUIET_BUTTON}
                onClick={workshop.skipTurn}
              >
                {copy.debate.skipTurn}
              </button>
            ) : null}
            {phase === "judging" ? <SantaDeliberation /> : null}
          </Section>
        ) : null}

        {error?.step === "verdict" ? (
          <ErrorPanel
            message={errorMessage}
            onRetry={workshop.retry}
            onReplay={replay ? undefined : switchToReplay}
            onReset={workshop.reset}
          />
        ) : null}

        {workshop.santaRevealProps ? (
          <Section id="judgment" label="The judgment">
            <SantaReveal
              {...workshop.santaRevealProps}
              onReason={() => setSpokenReason(verdictReason)}
              onDone={() => setRevealedReason(verdictReason)}
            />
            <div className="flex flex-wrap gap-4">
              {verdictReason && revealedReason === verdictReason ? (
                <GiftTagDownload
                  className={QUIET_BUTTON}
                  tag={{
                    recipientName: workshop.santaRevealProps.recipient.name,
                    giftName: workshop.santaRevealProps.pick.name,
                    poem: workshop.santaRevealProps.verdict.tagPoem,
                    toLabel: copy.verdict.tag.to,
                    byOrder: judgmentCopy.byOrder,
                    signOff: `${copy.verdict.tag.from} ${copy.verdict.tag.fromName}`,
                  }}
                />
              ) : null}
              {verdictReason && revealedReason === verdictReason ? (
                <ShareLinkButton
                  className={QUIET_BUTTON}
                  recipientName={workshop.santaRevealProps.recipient.name}
                  gift={workshop.santaRevealProps.pick}
                  verdict={workshop.santaRevealProps.verdict}
                />
              ) : null}
              {verdictReason && revealedReason === verdictReason ? (
                <SaveToNiceList
                  className={QUIET_BUTTON}
                  recipientName={workshop.santaRevealProps.recipient.name}
                  gift={workshop.santaRevealProps.pick}
                />
              ) : null}
              <button
                type="button"
                className={BUTTON}
                onClick={workshop.askAgain}
              >
                {copy.verdict.askAgain}
              </button>
              <button
                type="button"
                className={QUIET_BUTTON}
                onClick={() => {
                  workshop.reset();
                  setFormSeed({ key: `blank-${Date.now()}` });
                  window.scrollTo({ top: 0 });
                }}
              >
                {copy.errors.reset}
              </button>
            </div>
          </Section>
        ) : null}
        <NiceListPanel />
      </div>
    </main>
  );
}
