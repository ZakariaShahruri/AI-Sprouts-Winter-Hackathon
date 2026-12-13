"use client";

import { useId, useState, type FormEvent } from "react";

import { courtCopy } from "@/components/debate/courtCopy";
import { copy } from "@/lib/copy";
import type { HeckleBarProps } from "@/lib/props";
import { HECKLE_MAX } from "@/lib/schemas";

/** "Address the court": the audience shouts a line into the record. */
export function HeckleBar({ disabled = false, onHeckle }: HeckleBarProps) {
  const id = useId();
  const [text, setText] = useState("");
  const trimmed = text.trim();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || trimmed.length === 0) return;
    onHeckle(trimmed.slice(0, HECKLE_MAX));
    setText("");
  }

  return (
    <form className="grid gap-2" onSubmit={submit} data-heckle-bar>
      <label htmlFor={id} className="caps text-brass-bright">
        {courtCopy.addressCourt}
      </label>
      <div className="flex flex-wrap gap-4">
        <input
          id={id}
          name="heckle"
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={HECKLE_MAX}
          disabled={disabled}
          autoComplete="off"
          placeholder={copy.debate.heckle.placeholder}
          className="min-w-0 flex-1 basis-60 rounded-paper border-2 border-brass bg-surface-paper px-4 py-2 text-body text-ink placeholder:text-ink-muted disabled:cursor-not-allowed disabled:opacity-70"
        />
        <button
          type="submit"
          disabled={disabled || trimmed.length === 0}
          className="nameplate cursor-pointer hover:bg-brass-bright disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:bg-brass"
        >
          {courtCopy.enterRecord}
        </button>
      </div>
    </form>
  );
}
