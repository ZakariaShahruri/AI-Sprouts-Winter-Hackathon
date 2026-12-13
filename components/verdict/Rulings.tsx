import { INK_CLASS } from "@/components/debate/elfStyles";
import { judgmentCopy, ROMAN } from "@/components/verdict/judgmentCopy";
import { CHARACTERS } from "@/lib/characters";
import { copy } from "@/lib/copy";
import type { RulingsProps } from "@/lib/props";
import { ELF_IDS } from "@/lib/schemas";

/** Santa's ruling on each counsel, numbered I to III. */
export function Rulings({ rulings }: RulingsProps) {
  return (
    <section aria-label={copy.verdict.rulingsHeading}>
      <ol className="grid gap-6">
        {ELF_IDS.map((elf, index) => (
          <li
            key={elf}
            className="grid grid-cols-[2.5rem_1fr] gap-2 text-lede sm:grid-cols-[3.5rem_1fr]"
            data-ruling={elf}
          >
            <span className="numerals font-display text-margin">
              {ROMAN[index]}.
            </span>
            <p>
              <span className={`font-semibold ${INK_CLASS[elf]}`}>
                {judgmentCopy.asTo(CHARACTERS[elf].name)}
              </span>{" "}
              {rulings[elf]}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
