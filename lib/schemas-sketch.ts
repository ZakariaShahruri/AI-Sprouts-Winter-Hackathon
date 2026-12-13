import { z } from "zod";

import {
  GiftCategorySchema,
  GIFT_DESCRIPTION_MAX,
  GIFT_NAME_MAX,
} from "@/lib/schemas";

export const SketchRequestSchema = z.object({
  name: z.string().min(1).max(GIFT_NAME_MAX),
  description: z.string().max(GIFT_DESCRIPTION_MAX).default(""),
  category: GiftCategorySchema,
});
export type SketchRequest = z.infer<typeof SketchRequestSchema>;

export const SketchResponseSchema = z.object({ svg: z.string().min(1) });
export type SketchResponse = z.infer<typeof SketchResponseSchema>;
