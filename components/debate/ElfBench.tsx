import { courtCopy } from "@/components/debate/courtCopy";
import { ElfAvatar } from "@/components/debate/ElfAvatar";
import { plateStyle } from "@/components/debate/elfStyles";
import { CHARACTERS } from "@/lib/characters";
import type { ElfId, ElfMood } from "@/lib/schemas";

export type ElfBenchProps = {
  elf: ElfId;
  mood: ElfMood;
  cheers: number;
  speaking?: boolean;
};

/**
 * Frame classes for one counsel on the stage. The frame is wider than its
 * column, so neighbours overlap by about 12%. The speaker steps forward.
 */
export function stageFrameClass(speaking: boolean): string {
  return [
    "frame-portrait -mx-[0.375rem] w-[6.5rem] sm:-mx-2 sm:w-32 [&_svg]:size-full",
    "transition-transform duration-(--dur-base) ease-out",
    speaking ? "-translate-y-1 scale-110" : "",
  ]
    .filter(Boolean)
    .join(" ");
}

/**
 * One counsel on the stage: the portrait in its brass frame, the nameplate
 * and the gallery's cheer count. Three of these stand in a row on StageRow.
 */
export function ElfBench({
  elf,
  mood,
  cheers,
  speaking = false,
}: ElfBenchProps) {
  const { name } = CHARACTERS[elf];
  return (
    <li
      className="relative grid content-start justify-items-center gap-2 text-center data-speaking:z-10"
      style={plateStyle(elf)}
      data-elf={elf}
      data-speaking={speaking || undefined}
      aria-current={speaking ? "true" : undefined}
    >
      <div className={stageFrameClass(speaking)}>
        <ElfAvatar elf={elf} mood={mood} speaking={speaking} />
      </div>
      <p className="nameplate px-2">{name}</p>
      <p className="sr-only">{courtCopy.counsel[elf]}</p>
      <p className="grid justify-items-center text-surface-paper">
        <span
          className="numerals font-body text-count font-semibold"
          data-cheers={elf}
        >
          {cheers}
        </span>
        <span className="caps text-brass-bright">{courtCopy.cheers}</span>
      </p>
    </li>
  );
}

/** The little stage the three counsel stand on, frames overlapping. */
export const STAGE_ROW_CLASS = [
  "relative mx-auto grid w-full max-w-sm grid-cols-[repeat(3,5.75rem)] justify-center px-3 pt-2 pb-4 sm:grid-cols-[repeat(3,7rem)]",
  "before:absolute before:inset-x-0 before:top-[4.75rem] before:bottom-0 before:surface-bench sm:before:top-[5.75rem]",
].join(" ");
