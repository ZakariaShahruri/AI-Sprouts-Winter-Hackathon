import { useId } from "react";

import { petitionCopy } from "@/components/workshop/petitionCopy";
import { formatPrice } from "@/lib/budget";
import { CHARACTERS } from "@/lib/characters";
import { copy } from "@/lib/copy";
import type { IdeaCardProps } from "@/lib/props";
import type { ElfId, GiftCategory } from "@/lib/schemas";

/** Each category is a rubber stamp with its own border, not just a colour. */
const CATEGORY_STAMP: Record<GiftCategory, string> = {
  useful: "border-2 border-solid border-ink text-ink",
  meaningful: "border-4 border-double border-seal text-seal",
  wild: "border-2 border-dashed border-margin text-margin",
};

/** Literal class names so Tailwind sees them. */
const CHAMPION_BADGE: Record<ElfId, string> = {
  bolt: "border-bolt-ink text-bolt-ink before:bg-bolt-figure",
  holly: "border-holly-ink text-holly-ink before:bg-holly-figure",
  jinx: "border-jinx-ink text-jinx-ink before:bg-jinx-figure",
};

function CategoryStamp({ category }: { category: GiftCategory }) {
  return (
    <p
      className={`caps -rotate-3 justify-self-start px-2 py-0.5 ${CATEGORY_STAMP[category]}`}
      data-category={category}
    >
      {copy.ideas.categories[category]}
    </p>
  );
}

function ChampionBadges({ elves }: { elves: readonly ElfId[] }) {
  return (
    <div className="grid gap-2">
      <p className="caps text-ink-muted">{petitionCopy.championedBy}</p>
      <ul className="flex flex-wrap gap-2">
        {elves.map((elf) => (
          <li
            key={elf}
            data-champion={elf}
            className={`flex items-center gap-2 border-2 bg-surface-paper px-3 text-body font-semibold before:size-3 before:rounded-seal before:content-[''] ${CHAMPION_BADGE[elf]}`}
          >
            {CHARACTERS[elf].name}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One gift idea, entered into evidence on a paper card. */
export function IdeaCard({ gift, championedBy = [] }: IdeaCardProps) {
  const nameId = useId();
  const champions = [...new Set(championedBy)];
  return (
    <article
      aria-labelledby={nameId}
      data-gift={gift.id}
      className="grid h-full content-start gap-4 bg-surface-paper p-6 pt-10 text-ink shadow-lamp"
    >
      <CategoryStamp category={gift.category} />
      <h3 id={nameId} className="font-display text-title-3">
        {gift.name}
      </h3>
      <p className="text-body">{gift.description}</p>
      <p className="text-body">
        <span className="text-ink-muted">{copy.ideas.estimatedPrice}:</span>{" "}
        <span className="numerals font-semibold">
          {formatPrice(gift.estimatedPrice)}
        </span>
      </p>
      {champions.length > 0 && <ChampionBadges elves={champions} />}
    </article>
  );
}
