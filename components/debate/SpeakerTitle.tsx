import { CHARACTERS } from "@/lib/characters";
import { copy } from "@/lib/copy";
import type { ElfId } from "@/lib/schemas";

/** "BOLT, Counsel for the Useful". */
export function speakerTitle(elf: ElfId): string {
  return copy.court.speakerTitle
    .replace("{name}", CHARACTERS[elf].name.toUpperCase())
    .replace("{title}", copy.court.counsel[elf]);
}

/**
 * The line under the stage naming the elf who has the floor. Empty, at the
 * same height, when nobody does.
 */
export function SpeakerTitle({ elf }: { elf?: ElfId }) {
  return (
    <p
      className="min-h-(--spacing-line) text-center font-display text-body leading-(--spacing-line) text-surface-paper italic"
      data-speaker-title
    >
      {elf ? speakerTitle(elf) : null}
    </p>
  );
}
