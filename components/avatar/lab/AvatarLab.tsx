"use client";

import { useState } from "react";

import { Avatar } from "../Avatar";
import { CHARACTER_MOODS, type CharacterId } from "../types";

const LAB_SIZES = [48, 96, 192] as const;
const CAST = Object.keys(CHARACTER_MOODS) as CharacterId[];

function nameOf(character: CharacterId): string {
  return character[0]!.toUpperCase() + character.slice(1);
}

const BUTTON =
  "rounded border border-neutral-400 px-3 py-1 text-sm aria-pressed:bg-neutral-900 aria-pressed:text-white";

/** Dev-only playground for the avatar system: any character at three sizes. */
export function AvatarLab() {
  const [character, setCharacter] = useState<CharacterId>("bolt");
  const [mood, setMood] = useState<string>(CHARACTER_MOODS.bolt[0]);
  const moods: readonly string[] = CHARACTER_MOODS[character];

  function pick(next: CharacterId) {
    setCharacter(next);
    setMood(CHARACTER_MOODS[next][0]);
  }
  const [speaking, setSpeaking] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-8">
        {LAB_SIZES.map((size) => (
          <figure key={size} className="flex flex-col items-center gap-2">
            <Avatar
              character={character}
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
        <legend className="mb-2 text-sm font-semibold">Character</legend>
        {CAST.map((option) => (
          <button
            key={option}
            type="button"
            className={BUTTON}
            aria-pressed={character === option}
            onClick={() => pick(option)}
          >
            {nameOf(option)}
          </button>
        ))}
      </fieldset>

      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-2 text-sm font-semibold">Mood</legend>
        {moods.map((option) => (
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
