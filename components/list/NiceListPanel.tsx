"use client";

import { useSyncExternalStore } from "react";

import { NiceList } from "@/components/list/NiceList";
import {
  getNiceList,
  getServerNiceList,
  removeFromNiceList,
  subscribeNiceList,
} from "@/lib/nice-list";

/** The Nice List wired to storage. Hidden until something is saved. */
export function NiceListPanel() {
  const items = useSyncExternalStore(
    subscribeNiceList,
    getNiceList,
    getServerNiceList,
  );
  if (items.length === 0) return null;
  return <NiceList items={items} onRemove={removeFromNiceList} />;
}
