import { courtCopy } from "@/components/debate/courtCopy";
import type { HeckleBubbleProps } from "@/lib/props";

import { LineNumber } from "@/components/debate/LineNumber";

type Props = HeckleBubbleProps & { line?: number };

/** A shout from the gallery, entered into the record. */
export function HeckleBubble({ entry, line }: Props) {
  return (
    <li className="relative mb-8 italic" data-entry="heckle">
      {line !== undefined && <LineNumber line={line} />}
      <span className="block font-semibold text-margin not-italic">
        {courtCopy.fromGallery}
      </span>
      {entry.text}
    </li>
  );
}
