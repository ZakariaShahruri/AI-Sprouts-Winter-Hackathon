import { z } from "zod";

import { ELF_IDS } from "@/lib/schemas";

/** A heckle from a phone is shorter than one typed on the host screen. */
export const GALLERY_HECKLE_MAX = 80;
export const ROOM_ID_PATTERN = /^[a-z0-9]{6,16}$/;

export const GalleryPostSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("heckle"),
    text: z.string().trim().min(1).max(GALLERY_HECKLE_MAX),
  }),
  z.object({ kind: z.literal("cheer"), elf: z.enum(ELF_IDS) }),
]);

export type GalleryItem = z.infer<typeof GalleryPostSchema>;

export const GalleryPollSchema = z.object({
  items: z.array(GalleryPostSchema),
  next: z.number().int().min(0),
});

export type GalleryPoll = z.infer<typeof GalleryPollSchema>;
