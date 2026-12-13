import { useId } from "react";

import { judgmentCopy } from "@/components/verdict/judgmentCopy";
import { copy } from "@/lib/copy";
import type { GiftCardProps } from "@/lib/props";
import type { GiftCardInfo } from "@/lib/schemas";

const FIELDS: readonly (keyof GiftCardInfo)[] = [
  "priceRange",
  "whereToFind",
  "wrappingTip",
  "pairsWellWith",
];

/** "Particulars of the award": price, where to find it, wrapping, pairings. */
export function GiftCard({ gift, card }: GiftCardProps) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className="grid content-start gap-4 bg-surface-paper p-8 text-ink shadow-lamp"
      data-gift-card
    >
      <h3 id={headingId} className="caps text-margin">
        {judgmentCopy.particulars}
      </h3>
      <p className="font-display text-title-3">{gift.name}</p>
      <dl className="grid gap-4 text-body">
        {FIELDS.map((field) => (
          <div
            key={field}
            className="grid gap-1 border-t border-rule pt-3 sm:grid-cols-[11rem_1fr] sm:gap-4"
          >
            <dt className="font-semibold">{copy.verdict.card[field]}</dt>
            <dd className={field === "priceRange" ? "numerals" : undefined}>
              {card[field]}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-fine text-ink-muted">{copy.verdict.card.priceNote}</p>
    </section>
  );
}
