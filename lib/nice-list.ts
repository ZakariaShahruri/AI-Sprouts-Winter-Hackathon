import { SavedGiftSchema, type Gift, type SavedGift } from "@/lib/schemas";

export const NICE_LIST_KEY = "nice-list";

const EMPTY: SavedGift[] = [];
const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedItems: SavedGift[] = EMPTY;

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** Parses stored text, keeping only items that pass the schema. */
export function parseItems(raw: string | null): SavedGift[] {
  if (!raw) return EMPTY;
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return EMPTY;
    const items: SavedGift[] = [];
    for (const entry of data) {
      const result = SavedGiftSchema.safeParse(entry);
      if (result.success) items.push(result.data);
    }
    return items;
  } catch {
    return EMPTY;
  }
}

export function savedGiftId(recipientName: string, gift: Gift): string {
  return `${recipientName.trim().toLowerCase()}::${gift.id}`;
}

/** Stable snapshot for useSyncExternalStore: same array until storage changes. */
export function getNiceList(): SavedGift[] {
  let raw: string | null = null;
  try {
    raw = storage()?.getItem(NICE_LIST_KEY) ?? null;
  } catch {
    raw = null;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedItems = parseItems(raw);
  }
  return cachedItems;
}

export function getServerNiceList(): SavedGift[] {
  return EMPTY;
}

function write(items: SavedGift[]): void {
  try {
    storage()?.setItem(NICE_LIST_KEY, JSON.stringify(items));
  } catch {
    // Storage full or blocked: the list just doesn't persist.
  }
  listeners.forEach((listener) => listener());
}

export function isSaved(recipientName: string, gift: Gift): boolean {
  const id = savedGiftId(recipientName, gift);
  return getNiceList().some((item) => item.id === id);
}

/** Saves a gift for a recipient. Saving the same pair twice changes nothing. */
export function saveToNiceList(recipientName: string, gift: Gift): void {
  if (isSaved(recipientName, gift)) return;
  const item: SavedGift = {
    id: savedGiftId(recipientName, gift),
    recipientName,
    gift,
    savedAt: new Date().toISOString(),
  };
  write([...getNiceList(), item]);
}

export function removeFromNiceList(id: string): void {
  write(getNiceList().filter((item) => item.id !== id));
}

export function subscribeNiceList(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === NICE_LIST_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Groups items by recipient, in the order each recipient first appears. */
export function groupByRecipient(
  items: SavedGift[],
): { recipientName: string; items: SavedGift[] }[] {
  const groups = new Map<string, SavedGift[]>();
  for (const item of items) {
    const key = item.recipientName;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups].map(([recipientName, list]) => ({
    recipientName,
    items: list,
  }));
}
