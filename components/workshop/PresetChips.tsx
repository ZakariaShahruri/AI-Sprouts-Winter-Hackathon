"use client";

import { useId } from "react";

import { formatPrice } from "@/lib/budget";
import type { PresetChipsProps } from "@/lib/props";

import { petitionCopy } from "./petitionCopy";

const FOLDER_TAB =
  "before:absolute before:-top-4 before:left-0 before:h-4 before:w-1/2 before:bg-surface-paper before:content-[''] before:[clip-path:polygon(0_0,85%_0,100%_100%,0_100%)]";

/** The sample recipients as case folders. Sits on wood. */
export function PresetChips({
  presets,
  disabled = false,
  onPick,
}: PresetChipsProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="grid content-start gap-4">
      <h3 id={headingId} className="caps text-brass-bright">
        {petitionCopy.presetsHeading}
      </h3>
      <ul className="grid gap-8 pt-4">
        {presets.map((preset, index) => (
          <li key={preset.id}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onPick(preset)}
              data-preset={preset.id}
              className={`relative grid w-full cursor-pointer justify-items-start gap-1 bg-surface-paper px-5 pt-3 pb-4 text-left text-ink shadow-lamp-sm hover:shadow-lamp hover:outline-2 hover:outline-brass disabled:cursor-not-allowed ${FOLDER_TAB}`}
            >
              <span className="caps text-margin">
                {petitionCopy.caseLabel} {index + 1}
              </span>
              <span className="font-display text-title-3">{preset.label}</span>
              <span className="text-body text-ink-muted italic">
                {preset.recipient.interests.join(", ")}.{" "}
                <span className="numerals">
                  {formatPrice(preset.recipient.budget)}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
