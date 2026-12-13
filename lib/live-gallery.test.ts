import { beforeEach, describe, expect, it } from "vitest";

import {
  ROOM_TTL_SECONDS,
  addGalleryItem,
  readGalleryItems,
  resetMemoryGallery,
} from "@/lib/live-gallery";

describe("live gallery (memory fallback)", () => {
  beforeEach(() => resetMemoryGallery());

  it("returns items after the cursor", async () => {
    await addGalleryItem("room123", { kind: "heckle", text: "Ho ho" });
    await addGalleryItem("room123", { kind: "cheer", elf: "bolt" });
    const first = await readGalleryItems("room123", 0);
    expect(first.items).toHaveLength(2);
    expect(first.next).toBe(2);
    expect((await readGalleryItems("room123", 2)).items).toEqual([]);
  });

  it("keeps rooms apart and forgets them after the TTL", async () => {
    const t0 = 1_000;
    await addGalleryItem("roomaaa", { kind: "cheer", elf: "holly" }, t0);
    expect((await readGalleryItems("roombbb", 0, t0)).items).toEqual([]);
    const later = t0 + ROOM_TTL_SECONDS * 1000 + 1;
    expect((await readGalleryItems("roomaaa", 0, later)).items).toEqual([]);
  });
});
