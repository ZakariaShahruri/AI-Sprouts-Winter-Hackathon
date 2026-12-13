import { copy } from "@/lib/copy";

import { exhibitLabel } from "./exhibit";
import { IDEA_GRID } from "./IdeaCards";

type IdeaCardsSkeletonProps = {
  count?: number;
};

/** Blank exhibit cards while the ideas load. Still, no shimmer. */
export function IdeaCardsSkeleton({ count = 4 }: IdeaCardsSkeletonProps) {
  return (
    <section className="grid gap-8" aria-busy="true">
      <h2 className="font-display text-title-2 text-surface-paper">
        {copy.ideas.heading}
      </h2>
      <p
        role="status"
        className="justify-self-start bg-surface-paper px-6 py-4 font-display text-lede text-ink italic shadow-lamp"
      >
        {copy.loading.ideas}
      </p>
      <ol className={IDEA_GRID} aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <li key={index} className="relative pt-4" data-skeleton>
            <p className="nameplate absolute top-0 left-4">
              {exhibitLabel(index)}
            </p>
            <div className="grid gap-4 bg-surface-paper p-6 pt-10 shadow-lamp">
              <span className="h-6 w-24 border-2 border-dashed border-rule" />
              <span className="h-8 w-3/4 bg-rule" />
              <span className="h-4 w-full bg-rule" />
              <span className="h-4 w-5/6 bg-rule" />
              <span className="h-4 w-1/3 bg-rule" />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
