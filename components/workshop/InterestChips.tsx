"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";

import { copy } from "@/lib/copy";
import type { InterestChipsProps } from "@/lib/props";
import { INTEREST_LENGTH_MAX, INTERESTS_MAX } from "@/lib/schemas";

import { FieldError } from "./FieldError";
import { BLANK_INPUT, CAPTION } from "./fieldStyles";
import { addInterests, splitOnCommas } from "./interestList";

/**
 * Interests entered on the petition. Enter or a comma adds what's typed,
 * Backspace on an empty line strikes the last one.
 */
export function InterestChips({
  interests,
  disabled = false,
  error,
  onChange,
}: InterestChipsProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState("");
  const [triedOverLimit, setTriedOverLimit] = useState(false);

  const atLimit = interests.length >= INTERESTS_MAX;
  const message =
    error ??
    (triedOverLimit && atLimit ? copy.form.errors.interestsTooMany : undefined);

  /** Adds entries. Returns false if the limit turned any away. */
  function commit(entries: string[]): boolean {
    const result = addInterests(interests, entries);
    if (result.interests.length !== interests.length) {
      onChange(result.interests);
    }
    setTriedOverLimit(result.overLimit);
    return !result.overLimit;
  }

  function handleText(text: string) {
    const { complete, rest } = splitOnCommas(text);
    if (complete.length === 0 || commit(complete)) setDraft(rest);
    else setDraft(text.replaceAll(",", ""));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      if (draft.trim() && commit([draft])) setDraft("");
    } else if (event.key === "Backspace" && draft === "" && interests.length) {
      event.preventDefault();
      onChange(interests.slice(0, -1));
    }
  }

  function handleBlur() {
    if (draft.trim() && commit([draft])) setDraft("");
  }

  function remove(index: number) {
    onChange(interests.filter((_, i) => i !== index));
    inputRef.current?.focus();
  }

  return (
    <div className="grid">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {interests.length > 0 && (
          <ul className="contents">
            {interests.map((interest, index) => (
              <li
                key={interest}
                className="nameplate flex items-center gap-1 py-0 pr-1"
                data-interest={interest}
              >
                <span>{interest}</span>
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={`${copy.form.removeInterest}: ${interest}`}
                  onClick={() => remove(index)}
                  className="grid size-8 cursor-pointer place-items-center rounded-brass text-lede leading-none hover:bg-ink hover:text-surface-paper disabled:cursor-not-allowed"
                >
                  <span aria-hidden="true">×</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <input
          ref={inputRef}
          id={id}
          name="interest"
          autoComplete="off"
          enterKeyHint="enter"
          maxLength={INTEREST_LENGTH_MAX}
          placeholder={copy.form.placeholders.interests}
          value={draft}
          disabled={disabled}
          aria-invalid={message ? true : undefined}
          aria-describedby={`${hintId} ${errorId}`}
          onChange={(event) => handleText(event.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          className={`${BLANK_INPUT} flex-1 basis-56`}
        />
      </div>
      <p className={CAPTION}>
        <label htmlFor={id}>{copy.form.labels.interests}</label>.{" "}
        <span id={hintId}>{copy.form.hints.interests}</span>
      </p>
      <FieldError id={errorId} message={message} />
    </div>
  );
}
