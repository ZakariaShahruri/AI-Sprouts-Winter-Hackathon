import "server-only";

import type { GalleryItem, GalleryPoll } from "@/lib/live/gallery-types";

/**
 * Live gallery store. Each room is a list of items (heckles and cheers) that
 * lives for two hours. Uses the Upstash REST API when KV_REST_API_URL and
 * KV_REST_API_TOKEN are set, otherwise an in-memory map (CI and mock mode).
 */

export const ROOM_TTL_SECONDS = 2 * 60 * 60;
export const ROOM_MAX_ITEMS = 500;
const REQUEST_TIMEOUT_MS = 3000;

const memory = new Map<string, { items: GalleryItem[]; expires: number }>();

function kvConfig(): { url: string; token: string } | undefined {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  return url && token ? { url, token } : undefined;
}

const keyFor = (room: string) => `gallery:${room}`;

async function kvPipeline(
  config: { url: string; token: string },
  commands: Array<Array<string | number>>,
): Promise<Array<{ result?: unknown; error?: string }>> {
  const response = await fetch(`${config.url.replace(/\/$/, "")}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(commands),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`kv ${response.status}`);
  return (await response.json()) as Array<{ result?: unknown; error?: string }>;
}

function memoryRoom(room: string, now: number) {
  const found = memory.get(room);
  if (found && found.expires > now) return found;
  memory.delete(room);
  return undefined;
}

/** Adds an item. Returns false when the room is full. */
export async function addGalleryItem(
  room: string,
  item: GalleryItem,
  now: number = Date.now(),
): Promise<boolean> {
  const config = kvConfig();
  if (!config) {
    const entry = memoryRoom(room, now) ?? { items: [], expires: 0 };
    if (entry.items.length >= ROOM_MAX_ITEMS) return false;
    entry.items.push(item);
    entry.expires = now + ROOM_TTL_SECONDS * 1000;
    memory.set(room, entry);
    return true;
  }
  const key = keyFor(room);
  const [pushed] = await kvPipeline(config, [
    ["RPUSH", key, JSON.stringify(item)],
    ["EXPIRE", key, ROOM_TTL_SECONDS],
  ]);
  return typeof pushed?.result === "number" && pushed.result <= ROOM_MAX_ITEMS;
}

function parseItem(raw: unknown): GalleryItem | undefined {
  try {
    const value = JSON.parse(String(raw)) as Partial<GalleryItem>;
    if (value.kind === "heckle" && typeof value.text === "string") {
      return { kind: "heckle", text: value.text };
    }
    if (value.kind === "cheer" && typeof value.elf === "string") {
      return { kind: "cheer", elf: value.elf } as GalleryItem;
    }
  } catch {
    // A bad entry is skipped.
  }
  return undefined;
}

/** Items from index `since` on, plus the cursor to ask for next time. */
export async function readGalleryItems(
  room: string,
  since: number,
  now: number = Date.now(),
): Promise<GalleryPoll> {
  const config = kvConfig();
  if (!config) {
    const items = memoryRoom(room, now)?.items ?? [];
    return { items: items.slice(since), next: Math.max(since, items.length) };
  }
  const [range] = await kvPipeline(config, [
    ["LRANGE", keyFor(room), since, ROOM_MAX_ITEMS],
  ]);
  const raw = Array.isArray(range?.result) ? range.result : [];
  const items = raw.flatMap((entry) => parseItem(entry) ?? []);
  return { items, next: since + raw.length };
}

export function resetMemoryGallery(): void {
  memory.clear();
}
