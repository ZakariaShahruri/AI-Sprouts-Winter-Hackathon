"use client";

import { useState, type FormEvent } from "react";

import { CHARACTERS } from "@/lib/characters";
import { copy } from "@/lib/copy";
import { GALLERY_HECKLE_MAX, type GalleryItem } from "@/lib/live/gallery-types";
import { ELF_IDS } from "@/lib/schemas";

async function send(room: string, item: GalleryItem): Promise<string> {
  try {
    const response = await fetch(`/api/gallery/${room}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item),
    });
    if (response.ok) {
      return item.kind === "heckle"
        ? copy.gallery.heckleSent
        : copy.gallery.cheerSent;
    }
    return response.status === 422 ? copy.gallery.refused : copy.gallery.failed;
  } catch {
    return copy.gallery.failed;
  }
}

/** The phone view: a heckle box and one applause button per elf. */
export function GalleryRoom({ room }: { room: string }) {
  const [text, setText] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    setText("");
    setNotice(await send(room, { kind: "heckle", text: trimmed }));
  }

  return (
    <main className="mx-auto grid max-w-md gap-6 p-6">
      <header className="grid gap-1">
        <h1 className="font-display text-title">{copy.gallery.pageHeading}</h1>
        <p className="text-ink-muted">{copy.gallery.pageIntro}</p>
      </header>
      <form className="grid gap-2" onSubmit={submit}>
        <label htmlFor="gallery-heckle" className="caps text-brass-bright">
          {copy.gallery.heckleLabel}
        </label>
        <input
          id="gallery-heckle"
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={GALLERY_HECKLE_MAX}
          autoComplete="off"
          placeholder={copy.gallery.hecklePlaceholder}
          className="rounded-paper border-2 border-brass bg-surface-paper px-4 py-2 text-body text-ink placeholder:text-ink-muted"
        />
        <button
          type="submit"
          disabled={text.trim().length === 0}
          className="nameplate cursor-pointer hover:bg-brass-bright disabled:cursor-not-allowed disabled:opacity-70"
        >
          {copy.gallery.heckleSend}
        </button>
      </form>
      <div
        role="group"
        aria-label={copy.gallery.cheerHeading}
        className="grid gap-2"
      >
        <p className="caps text-brass-bright">{copy.gallery.cheerHeading}</p>
        {ELF_IDS.map((elf) => (
          <button
            key={elf}
            type="button"
            onClick={async () =>
              setNotice(await send(room, { kind: "cheer", elf }))
            }
            className="surface-bench cursor-pointer px-3 py-3 font-semibold text-surface-paper hover:text-brass-bright"
          >
            {copy.court.applaud.replace("{name}", CHARACTERS[elf].name)}
          </button>
        ))}
      </div>
      <p role="status" className="min-h-6 text-ink-muted">
        {notice}
      </p>
    </main>
  );
}
