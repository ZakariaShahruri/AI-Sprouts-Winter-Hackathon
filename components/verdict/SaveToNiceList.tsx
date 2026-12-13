"use client";

import { useSyncExternalStore } from "react";

import { copy } from "@/lib/copy";
import {
  getNiceList,
  getServerNiceList,
  saveToNiceList,
  savedGiftId,
  subscribeNiceList,
} from "@/lib/nice-list";
import type { Gift } from "@/lib/schemas";

type SaveToNiceListProps = {
  recipientName: string;
  gift: Gift;
  className?: string;
};

/** Saves the verdict to the Nice List, then shows it as saved. */
export function SaveToNiceList({
  recipientName,
  gift,
  className,
}: SaveToNiceListProps) {
  const items = useSyncExternalStore(
    subscribeNiceList,
    getNiceList,
    getServerNiceList,
  );
  const id = savedGiftId(recipientName, gift);
  const saved = items.some((item) => item.id === id);
  return (
    <button
      type="button"
      className={className}
      disabled={saved}
      onClick={() => saveToNiceList(recipientName, gift)}
    >
      {saved ? copy.verdict.saved : copy.verdict.save}
    </button>
  );
}
