"use client";

import { useState, useSyncExternalStore } from "react";

import { FamilyPanel } from "@/components/list/FamilyPanel";
import { NiceList } from "@/components/list/NiceList";
import { copy } from "@/lib/copy";
import { canPlanFamily } from "@/lib/family/request";
import { flags } from "@/lib/flags";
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
  const [familyOpen, setFamilyOpen] = useState(false);
  if (items.length === 0) return null;
  const canPlan = flags.familyMode && canPlanFamily(items);
  return (
    <div className="grid content-start gap-0">
      <NiceList items={items} onRemove={removeFromNiceList} />
      {canPlan ? (
        <div className="grid gap-3 bg-surface-paper px-6 pb-6 text-ink">
          {familyOpen && canPlanFamily(items) ? (
            <FamilyPanel items={items} onClose={() => setFamilyOpen(false)} />
          ) : (
            <button
              type="button"
              data-family-open
              onClick={() => setFamilyOpen(true)}
              className="cursor-pointer text-left underline"
            >
              {copy.family.open}
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}
