import { useId } from "react";

import { copy } from "@/lib/copy";
import type { IdeaCardsProps } from "@/lib/props";

import { exhibitLabel } from "./exhibit";
import { IdeaCard } from "./IdeaCard";

export const IDEA_GRID = "grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3";

/** The gift ideas as numbered exhibits. Sits on wood. */
export function IdeaCards({ gifts, championsByGift = {} }: IdeaCardsProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="grid gap-8">
      <h2
        id={headingId}
        className="font-display text-title-2 text-surface-paper"
      >
        {copy.ideas.heading}
      </h2>
      {gifts.length === 0 ? (
        <p className="justify-self-start bg-surface-paper px-6 py-4 text-body text-ink shadow-lamp">
          {copy.ideas.empty}
        </p>
      ) : (
        <ol className={IDEA_GRID}>
          {gifts.map((gift, index) => (
            <li key={gift.id} className="relative pt-4">
              <p className="nameplate absolute top-0 left-4" data-exhibit>
                {exhibitLabel(index)}
              </p>
              <IdeaCard gift={gift} championedBy={championsByGift[gift.id]} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
