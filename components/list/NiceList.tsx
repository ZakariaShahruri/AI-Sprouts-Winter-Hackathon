"use client";

import { copy } from "@/lib/copy";
import { groupByRecipient } from "@/lib/nice-list";
import type { SavedListProps } from "@/lib/props";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

/** A calm panel of saved gifts, grouped by recipient. */
export function NiceList({ items, onRemove }: SavedListProps) {
  const groups = groupByRecipient(items);
  return (
    <section
      aria-labelledby="nice-list-heading"
      data-nice-list
      className="grid content-start gap-4 bg-surface-paper p-6 text-ink shadow-lamp"
    >
      <h2 id="nice-list-heading" className="caps text-margin">
        {copy.list.heading}
      </h2>
      {groups.length === 0 ? (
        <p className="text-body">{copy.list.empty}</p>
      ) : (
        groups.map((group) => (
          <div key={group.recipientName} className="grid gap-2">
            <h3 className="font-display text-title-3">{group.recipientName}</h3>
            <ul className="grid gap-2">
              {group.items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-2 text-body"
                >
                  <span>
                    {item.gift.name}
                    <span className="text-margin">
                      {" "}
                      · {money.format(item.gift.estimatedPrice)}
                    </span>
                  </span>
                  <button
                    type="button"
                    className="cursor-pointer text-margin underline"
                    aria-label={`${copy.list.remove} ${item.gift.name} for ${group.recipientName}`}
                    onClick={() => onRemove(item.id)}
                  >
                    {copy.list.remove}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
    </section>
  );
}
