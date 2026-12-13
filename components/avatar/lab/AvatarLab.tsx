"use client";

import { useState } from "react";

import { Avatar } from "../Avatar";
import { CHARACTER_MOODS, type MoodOf } from "../types";

const LAB_SIZES = [48, 96, 192] as const;
const BOLT_MOODS = CHARACTER_MOODS.bolt;

const BUTTON =
  "rounded border border-neutral-400 px-3 py-1 text-sm aria-pressed:bg-neutral-900 aria-pressed:text-white";

/** Dev-only playground for the avatar system: Bolt at three sizes. */
export function AvatarLab() {
  const [mood, setMood] = useState<MoodOf<"bolt">>("neutral");
  const [speaking, setSpeaking] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-8">
        {LAB_SIZES.map((size) => (
          <figure key={size} className="flex flex-col items-center gap-2">
            <Avatar
              character="bolt"
              mood={mood}
              speaking={speaking}
              size={size}
            />
            <figcaption className="text-xs text-neutral-600">
              {size}px
            </figcaption>
          </figure>
        ))}
      </div>

      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-2 text-sm font-semibold">Mood</legend>
        {BOLT_MOODS.map((option) => (
          <button
            key={option}
            type="button"
            className={BUTTON}
            aria-pressed={mood === option}
            onClick={() => setMood(option)}
          >
            {option}
          </button>
        ))}
      </fieldset>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={speaking}
          onChange={(event) => setSpeaking(event.target.checked)}
        />
        Speaking
      </label>
    </div>
  );
}
