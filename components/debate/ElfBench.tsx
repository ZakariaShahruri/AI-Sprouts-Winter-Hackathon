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
 * One counsel's bench: the portrait in its brass frame, the nameplate, the
 * counsel title and the gallery's cheer count. Stacks on phones, sits in a
 * row on wider screens.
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
      className="surface-bench grid content-start justify-items-center gap-2 p-3 text-center lg:grid-cols-[8rem_1fr] lg:items-center lg:justify-items-start lg:gap-4 lg:p-4 lg:text-left"
      style={plateStyle(elf)}
      data-elf={elf}
      data-speaking={speaking || undefined}
      aria-current={speaking ? "true" : undefined}
    >
      <div className="frame-portrait w-20 sm:w-28 lg:w-32 [&_svg]:size-full">
        <ElfAvatar elf={elf} mood={mood} speaking={speaking} />
      </div>
      <div className="grid justify-items-center gap-1 lg:justify-items-start">
        <p className="nameplate px-2 sm:px-3">{name}</p>
        <p className="hidden caps text-brass-bright sm:block">
          {courtCopy.counsel[elf]}
        </p>
        <p className="flex flex-col items-center text-surface-paper sm:flex-row sm:items-baseline sm:gap-2">
          <span
            className="numerals font-body text-count font-semibold"
            data-cheers={elf}
          >
            {cheers}
          </span>
          <span className="caps text-brass-bright">{courtCopy.cheers}</span>
        </p>
      </div>
    </li>
  );
}
