"use client";

import { useState } from "react";

import { copy } from "@/lib/copy";
import { flags } from "@/lib/flags";
import type { Gift, Verdict } from "@/lib/schemas";
import { encodeShare, sharePayload, shareUrl } from "@/lib/share";

type ShareLinkButtonProps = {
  recipientName: string;
  gift: Gift;
  verdict: Verdict;
  className?: string;
};

type State = "idle" | "copied" | "too-long";

/** Copies a link that holds the whole verdict in its hash. */
export function ShareLinkButton({
  recipientName,
  gift,
  verdict,
  className,
}: ShareLinkButtonProps) {
  const [state, setState] = useState<State>("idle");
  if (!flags.shareLink) return null;

  async function copyLink() {
    const hash = await encodeShare(sharePayload(recipientName, gift, verdict));
    const url = shareUrl(window.location.origin, hash);
    if (!url) {
      setState("too-long");
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt(copy.verdict.share.copy, url);
    }
    setState("copied");
  }

  return (
    <>
      <button
        type="button"
        className={className}
        data-share-link
        onClick={() => void copyLink()}
      >
        {state === "copied"
          ? copy.verdict.share.copied
          : copy.verdict.share.copy}
      </button>
      {state === "too-long" ? (
        <p role="status">{copy.verdict.share.tooLong}</p>
      ) : null}
    </>
  );
}
