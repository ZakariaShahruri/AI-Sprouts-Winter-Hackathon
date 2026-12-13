"use client";

import { useEffect, useId } from "react";

import { CharacterFigure } from "@/components/debate/ElfAvatar";
import { plateStyle } from "@/components/debate/elfStyles";
import { GiftCard } from "@/components/verdict/GiftCard";
import { GiftTag } from "@/components/verdict/GiftTag";
import { judgmentCopy } from "@/components/verdict/judgmentCopy";
import { Rulings } from "@/components/verdict/Rulings";
import { copy } from "@/lib/copy";
import type { SantaRevealProps } from "@/lib/props";

/**
 * Santa's judgment on paper, then the gift tag and the particulars card.
 * There is no reveal animation yet, so the reveal is done once it mounts.
 */
export function SantaReveal({
  verdict,
  pick,
  recipient,
  onDone,
}: SantaRevealProps) {
  const titleId = useId();

  useEffect(() => {
    onDone?.();
    // Once per mount: a new onDone identity is not a new reveal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="grid gap-8" data-santa-reveal>
      <article
        aria-labelledby={titleId}
        className="relative bg-surface-paper px-6 py-10 text-ink shadow-lamp sm:px-12 sm:py-14"
      >
        <p className="caps text-margin">{judgmentCopy.court}</p>
        <div className="mt-6 flex flex-wrap items-center gap-6">
          <div
            className="frame-portrait w-24 shrink-0 sm:w-32 [&_svg]:size-full"
            style={plateStyle("santa")}
          >
            <CharacterFigure character="santa" mood={verdict.santaMood} />
          </div>
          <div className="grid gap-2">
            <h2 id={titleId} className="font-display text-title-2 italic">
              {judgmentCopy.inTheMatter(recipient.name)}
            </h2>
            <p className="font-display text-lede text-santa-ink">
              {copy.verdict.order}
            </p>
          </div>
        </div>

        <div className="mt-10">
          <Rulings rulings={verdict.rulings} />
        </div>

        <p className="mt-12 caps text-margin">{judgmentCopy.ordered}</p>
        <p
          className="mt-2 font-display text-title-2 break-words text-ink sm:text-gift"
          data-pick
        >
          {pick.name}
        </p>
        <p className="mt-6 max-w-prose text-body">{verdict.reason}</p>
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
      </article>

      <div className="grid gap-8 md:grid-cols-[minmax(0,22rem)_1fr]">
        <GiftTag recipientName={recipient.name} poem={verdict.tagPoem} />
        <GiftCard gift={pick} card={verdict.card} />
      </div>
    </div>
  );
}
