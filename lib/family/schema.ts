import { z } from "zod";

import {
  BUDGET_MAX,
  GIFT_NAME_MAX,
  GiftCategorySchema,
  NAME_MAX,
} from "@/lib/schemas";

export const FAMILY_MIN_PEOPLE = 2;
export const FAMILY_MAX_PEOPLE = 8;
export const FAMILY_MAX_GIFTS_EACH = 6;
export const FAMILY_REASON_MAX = 160;

const CandidateSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(GIFT_NAME_MAX),
  price: z.number().positive().max(BUDGET_MAX),
  category: GiftCategorySchema,
});
export type FamilyCandidate = z.infer<typeof CandidateSchema>;

const PersonSchema = z.object({
  name: z.string().trim().min(1).max(NAME_MAX),
  gifts: z.array(CandidateSchema).min(1).max(FAMILY_MAX_GIFTS_EACH),
});
export type FamilyPerson = z.infer<typeof PersonSchema>;

export const FamilyRequestSchema = z.object({
  totalBudget: z
    .number()
    .min(1)
    .max(BUDGET_MAX * FAMILY_MAX_PEOPLE),
  people: z.array(PersonSchema).min(FAMILY_MIN_PEOPLE).max(FAMILY_MAX_PEOPLE),
});
export type FamilyRequest = z.infer<typeof FamilyRequestSchema>;

export const FamilyAllocationSchema = z.object({
  recipientName: z.string().min(1).max(NAME_MAX),
  giftId: z.string().min(1).max(80),
  allocation: z
    .number()
    .min(0)
    .max(BUDGET_MAX * FAMILY_MAX_PEOPLE),
  reason: z.string().min(1).max(FAMILY_REASON_MAX),
});
export type FamilyAllocation = z.infer<typeof FamilyAllocationSchema>;

export const FamilyModelOutputSchema = z.object({
  allocations: z.array(FamilyAllocationSchema).min(1).max(FAMILY_MAX_PEOPLE),
});

export const FamilyResponseSchema = z.object({
  allocations: z.array(FamilyAllocationSchema),
  fallback: z.boolean(),
});
export type FamilyResponse = z.infer<typeof FamilyResponseSchema>;
