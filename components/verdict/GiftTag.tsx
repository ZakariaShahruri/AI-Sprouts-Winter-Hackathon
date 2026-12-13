import { judgmentCopy } from "@/components/verdict/judgmentCopy";
import { GiftSketch } from "@/components/sketch/GiftSketch";
import { copy } from "@/lib/copy";
import { flags } from "@/lib/flags";
import type { GiftTagProps } from "@/lib/props";

/** The paper gift tag: who it's for, Santa's four-line poem and his order. */
export function GiftTag({ recipientName, poem, gift }: GiftTagProps) {
  return (
    <figure
      className="relative grid content-start gap-4 bg-surface-paper px-8 pt-14 pb-8 text-ink shadow-lamp"
      data-gift-tag
    >
      <span
        aria-hidden="true"
        className="absolute top-5 left-1/2 size-5 -translate-x-1/2 rounded-seal border-4 border-brass bg-surface-wood"
      />
      <figcaption className="font-display text-title-3">
        {copy.verdict.tag.to} {recipientName}
      </figcaption>
      {flags.sketch && gift ? <GiftSketch gift={gift} /> : null}
      <blockquote className="grid font-display text-lede italic">
        {poem.map((line, index) => (
          <p key={index}>{line}</p>
        ))}
      </blockquote>
      <p className="caps text-seal">{judgmentCopy.byOrder}</p>
    </figure>
  );
}
