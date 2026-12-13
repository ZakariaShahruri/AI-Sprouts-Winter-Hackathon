import { isFamilyFriendly } from "@/lib/content-guard";
import type { GalleryItem } from "@/lib/live/gallery-types";

/** True when a post is safe to put in front of the court. */
export function passesGuard(item: GalleryItem): boolean {
  return item.kind === "cheer" || isFamilyFriendly(item.text);
}
