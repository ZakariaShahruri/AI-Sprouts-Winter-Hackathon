"use client";

import { useId, useMemo, useRef } from "react";

import { Avatar } from "@/components/avatar/Avatar";
import { plateStyle } from "@/components/debate/elfStyles";
import { GiftCard } from "@/components/verdict/GiftCard";
import { GiftTag } from "@/components/verdict/GiftTag";
import { judgmentCopy } from "@/components/verdict/judgmentCopy";
import { revealCopy } from "@/components/verdict/revealCopy";
import { revealProps } from "@/components/verdict/revealProps";
import {
  REVEAL_STEP,
  revealPlan,
  rulingsShown,
} from "@/components/verdict/revealSteps";
import { Rulings } from "@/components/verdict/Rulings";
import { useRevealSequence } from "@/components/verdict/useRevealSequence";
import { copy } from "@/lib/copy";
import type { SantaRevealProps } from "@/lib/props";

/**
 * Santa's judgment, revealed as a show: the gavel strikes, Santa beams, the
 * order is stamped, the gift is named, each counsel is ruled on, and the tag
 * and card follow, each held long enough to read. Skip or reduced motion
 * goes straight to the end.
 */
export function SantaReveal({
  verdict,
  pick,
  recipient,
  onDone,
  onReason,
}: SantaRevealProps & {
  /** Called once when the gift and reason come on screen. */
  onReason?: () => void;
}) {
  const titleId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const plan = useMemo(
    () => revealPlan(verdict, pick.name),
    [verdict, pick.name],
  );
  const { step, done, skip } = useRevealSequence(plan, onDone, onReason);
  const striking = step === REVEAL_STEP.strike;
  const at = (beat: number) => step >= beat;

  function skipToVerdict() {
    skip();
    titleRef.current?.focus();
  }

  return (
    <div className="grid gap-8" data-santa-reveal data-step={step}>
      {done ? null : (
        <button
          type="button"
          onClick={skipToVerdict}
          className="cursor-pointer justify-self-end border border-brass-bright px-6 py-2 text-label text-brass-bright caps hover:bg-surface-bench"
          data-skip-reveal
        >
          {revealCopy.skip}
        </button>
      )}

      <article
        aria-labelledby={titleId}
        aria-busy={!done}
        className={[
          "relative bg-surface-paper px-6 py-10 text-ink shadow-lamp sm:px-12 sm:py-14",
          striking ? "reveal-shake" : "",
        ].join(" ")}
      >
        <p className="caps text-margin">{judgmentCopy.court}</p>
        <div className="mt-6 flex flex-wrap items-center gap-6">
          <div
            className={[
              "relative frame-portrait w-28 shrink-0 sm:w-44 [&_svg]:size-full",
              striking ? "reveal-gavel" : "",
            ].join(" ")}
            style={plateStyle("santa")}
          >
            <Avatar
              character="santa"
              mood={at(REVEAL_STEP.delighted) ? "delighted" : "pondering"}
              speaking={false}
            />
            {striking ? (
              <span
                aria-hidden="true"
                className="reveal-bang absolute -top-4 -right-6 bg-seal px-2 py-1 font-display text-lede text-surface-paper"
              >
                {revealCopy.bang}
              </span>
            ) : null}
          </div>
          <div className="grid gap-2">
            <h2
              id={titleId}
              ref={titleRef}
              tabIndex={-1}
              className="font-display text-title-2 italic"
            >
              {judgmentCopy.inTheMatter(recipient.name)}
            </h2>
            <p className="font-display text-lede text-santa-ink">
              {copy.verdict.order}
            </p>
          </div>
        </div>

        <p
          {...revealProps(
            at(REVEAL_STEP.ordered),
            "mt-12 caps text-margin",
            "reveal-stamp",
          )}
        >
          {judgmentCopy.ordered}
        </p>
        <div {...revealProps(at(REVEAL_STEP.gift))}>
          <p
            className="mt-2 font-display text-title-2 break-words text-ink sm:text-gift"
            data-pick
          >
            {pick.name}
          </p>
          <p className="mt-6 max-w-prose text-body">{verdict.reason}</p>
        </div>

        <div className="mt-10">
          <Rulings rulings={verdict.rulings} shown={rulingsShown(step)} />
        </div>

        <div {...revealProps(at(REVEAL_STEP.tag))}>
          {verdict.crowdNote && (
            <p className="mt-6 max-w-prose text-body" data-crowd-note>
              <span className="font-semibold">{judgmentCopy.courtNotes}</span>{" "}
              {verdict.crowdNote}
            </p>
          )}

          <div className="mt-12 flex flex-wrap items-end justify-between gap-8">
            <div className="min-w-56 border-t-2 border-ink pt-2">
              <p className="font-display text-title-3 italic">
                {judgmentCopy.signedBy}
              </p>
              <p className="text-body text-ink-muted">
                {judgmentCopy.signedRole}
              </p>
            </div>
            <div className="seal" aria-hidden="true">
              {judgmentCopy.sealInitials}
            </div>
          </div>
        </div>
      </article>

      <div
        {...revealProps(
          at(REVEAL_STEP.tag),
          "grid gap-8 md:grid-cols-[minmax(0,22rem)_1fr]",
        )}
      >
        <GiftTag recipientName={recipient.name} poem={verdict.tagPoem} />
        <GiftCard gift={pick} card={verdict.card} />
      </div>
    </div>
  );
}
