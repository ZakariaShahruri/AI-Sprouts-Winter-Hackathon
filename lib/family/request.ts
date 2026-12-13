import { groupByRecipient } from "@/lib/nice-list";
import {
  FAMILY_MAX_GIFTS_EACH,
  FAMILY_MAX_PEOPLE,
  FAMILY_MIN_PEOPLE,
  type FamilyRequest,
} from "@/lib/family/schema";
import type { SavedGift } from "@/lib/schemas";

/** How many different people are on the list. */
export function countPeople(items: readonly SavedGift[]): number {
  return groupByRecipient([...items]).length;
}

export function canPlanFamily(items: readonly SavedGift[]): boolean {
  return countPeople(items) >= FAMILY_MIN_PEOPLE;
}

/** A starting budget: the average gift price for each person, summed. */
export function suggestBudget(items: readonly SavedGift[]): number {
  const groups = groupByRecipient([...items]).slice(0, FAMILY_MAX_PEOPLE);
  const total = groups.reduce((sum, group) => {
    const prices = group.items.map((i) => i.gift.estimatedPrice);
    return sum + prices.reduce((a, b) => a + b, 0) / prices.length;
  }, 0);
  return Math.max(1, Math.round(total));
}

/** Builds the API request from the Nice List and one total budget. */
export function buildFamilyRequest(
  items: readonly SavedGift[],
  totalBudget: number,
): FamilyRequest {
  const groups = groupByRecipient([...items]).slice(0, FAMILY_MAX_PEOPLE);
  return {
    totalBudget,
    people: groups.map((group) => ({
      name: group.recipientName,
      gifts: group.items.slice(0, FAMILY_MAX_GIFTS_EACH).map((item) => ({
        id: item.gift.id,
        name: item.gift.name,
        price: item.gift.estimatedPrice,
        category: item.gift.category,
      })),
    })),
  };
}
