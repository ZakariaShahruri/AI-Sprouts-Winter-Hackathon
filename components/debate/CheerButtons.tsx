import { copy } from "@/lib/copy";
import { plateStyle } from "@/components/debate/elfStyles";
import { CHARACTERS } from "@/lib/characters";
import type { CheerButtonsProps } from "@/lib/props";
import { playCheer } from "@/lib/sound";
import { ELF_IDS } from "@/lib/schemas";

/** One "Applaud" button per counsel, each showing the gallery's count. */
export function CheerButtons({
  tally,
  disabled = false,
  onCheer,
}: CheerButtonsProps) {
  return (
    <div
      role="group"
      aria-label={copy.court.applaudGroup}
      className="grid grid-cols-3 gap-2 lg:grid-cols-1"
    >
      {ELF_IDS.map((elf) => {
        const label = copy.court.applaud.replace(
          "{name}",
          CHARACTERS[elf].name,
        );
        return (
          <button
            key={elf}
            type="button"
            disabled={disabled}
            onClick={() => {
              playCheer();
              onCheer(elf);
            }}
            style={plateStyle(elf)}
            className="surface-bench flex cursor-pointer flex-wrap items-baseline justify-center gap-x-2 px-3 py-2 font-semibold text-surface-paper hover:text-brass-bright disabled:cursor-not-allowed disabled:opacity-70 lg:justify-between"
          >
            <span>{label}</span>
            <span className="numerals text-brass-bright">{tally[elf]}</span>
          </button>
        );
      })}
    </div>
  );
}
