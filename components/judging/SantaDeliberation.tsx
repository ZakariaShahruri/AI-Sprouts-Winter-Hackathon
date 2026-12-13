"use client";

import { useEffect, useState } from "react";

import { Avatar } from "@/components/avatar/Avatar";
import { plateStyle } from "@/components/debate/elfStyles";
import { deliberationLines } from "@/components/judging/deliberationCopy";
import { copy } from "@/lib/copy";
import { playDrumroll } from "@/lib/sound";

export const LINE_INTERVAL_MS = 2600;

/**
 * Santa ponders while his call runs: court lines rotate under him to a soft
 * drumroll. The drumroll stops the moment this unmounts.
 */
export function SantaDeliberation() {
  const [lineIndex, setLineIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLineIndex((index) => (index + 1) % deliberationLines.length);
    }, LINE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => playDrumroll(), []);

  return (
    <div
      className="flex flex-wrap items-center gap-6 justify-self-start bg-surface-paper px-6 py-5 text-ink shadow-lamp-sm"
      data-santa-deliberation
    >
      <div
        className="frame-portrait w-20 shrink-0 sm:w-24 [&_svg]:size-full"
        style={plateStyle("santa")}
      >
        <Avatar character="santa" mood="pondering" speaking={false} />
      </div>
      <div className="grid gap-1">
        <p role="status" className="font-display text-lede italic">
          {copy.loading.santa}
        </p>
        <p
          key={lineIndex}
          className="deliberation-line text-body text-ink-muted"
          data-deliberation-line
        >
          {deliberationLines[lineIndex]}
        </p>
      </div>
    </div>
  );
}
