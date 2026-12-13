"use client";

import { useState } from "react";

import {
  drawGiftTag,
  giftTagFileName,
  pageFonts,
  type GiftTagImage,
} from "@/components/verdict/giftTagImage";

// Brief wording; copy.verdict.tag.download says "Download tag".
const LABEL = "Download the gift tag";

type GiftTagDownloadProps = {
  tag: GiftTagImage;
  className?: string;
};

function canvasBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

async function saveTag(tag: GiftTagImage): Promise<void> {
  await document.fonts?.ready;
  const canvas = document.createElement("canvas");
  if (!drawGiftTag(canvas, tag, pageFonts())) return;
  const blob = await canvasBlob(canvas);
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = giftTagFileName(tag.recipientName);
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Saves Santa's gift tag as a PNG, drawn on a canvas in the tag's style. */
export function GiftTagDownload({ tag, className }: GiftTagDownloadProps) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={className}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await saveTag(tag);
        } catch {
          // Decoration: a failed download leaves the page as it was.
        } finally {
          setBusy(false);
        }
      }}
    >
      {LABEL}
    </button>
  );
}
