"use client";

import { useState } from "react";

import { copy } from "@/lib/copy";
import { buildFamilyRequest, suggestBudget } from "@/lib/family/request";
import { FamilyResponseSchema, type FamilyResponse } from "@/lib/family/schema";
import type { SavedGift } from "@/lib/schemas";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

type Props = { items: SavedGift[]; onClose: () => void };

/** Santa splits one budget across everyone on the Nice List. */
export function FamilyPanel({ items, onClose }: Props) {
  const [budget, setBudget] = useState(String(suggestBudget(items)));
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [result, setResult] = useState<FamilyResponse | null>(null);

  const total = Number(budget);
  const valid = Number.isFinite(total) && total >= 1;
  const gifts = new Map(
    items.map((i) => [`${i.recipientName}::${i.gift.id}`, i.gift]),
  );

  async function ask() {
    if (!valid || busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch("/api/family", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(buildFamilyRequest(items, total)),
      });
      const data = FamilyResponseSchema.safeParse(await response.json());
      if (!response.ok || !data.success) throw new Error("bad response");
      setResult(data.data);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  const spent = result?.allocations.reduce((s, a) => s + a.allocation, 0) ?? 0;

  return (
    <div data-family-panel className="grid gap-3 border-t border-rule pt-4">
      <h3 className="font-display text-title-3">{copy.family.heading}</h3>
      <label className="grid gap-1 text-body">
        <span className="text-margin">{copy.family.budgetLabel}</span>
        <input
          type="number"
          min={1}
          inputMode="decimal"
          value={budget}
          onChange={(e) => setBudget(e.target.value)}
          className="border border-rule bg-surface-paper p-2"
        />
      </label>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={!valid || busy}
          onClick={ask}
          className="cursor-pointer underline disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? copy.family.asking : copy.family.ask}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer text-margin underline"
        >
          {copy.family.close}
        </button>
      </div>
      {failed ? <p role="alert">{copy.family.failed}</p> : null}
      {result ? (
        <div aria-live="polite" className="grid gap-2">
          {result.fallback ? (
            <p className="text-margin">{copy.family.fallbackNote}</p>
          ) : null}
          <ul className="grid gap-2">
            {result.allocations.map((a) => (
              <li
                key={a.recipientName}
                className="border-t border-rule pt-2 text-body"
              >
                <strong>{a.recipientName}</strong>:{" "}
                <span>
                  {gifts.get(`${a.recipientName}::${a.giftId}`)?.name ??
                    a.giftId}
                </span>
                <span className="text-margin">
                  {" "}
                  · {money.format(a.allocation)}
                </span>
                <p className="text-margin">{a.reason}</p>
              </li>
            ))}
          </ul>
          <p className="text-margin">
            {copy.family.totalLine}: {money.format(spent)} /{" "}
            {money.format(total)}
          </p>
        </div>
      ) : null}
    </div>
  );
}
