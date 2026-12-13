import { copy } from "@/lib/copy";

import { LineNumber } from "@/components/debate/LineNumber";

type Props = { text: string; line?: number };

/** Santa cutting in from the bench with a stern line for the record. */
export function SantaInterruption({ text, line }: Props) {
  return (
    <li className="relative mb-8 italic" data-entry="santa">
      {line !== undefined && <LineNumber line={line} />}
      <span className="block font-semibold text-margin not-italic">
        {copy.court.fromBench}
      </span>
      {text}
    </li>
  );
}
