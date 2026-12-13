import type { FamilyAllocation, FamilyRequest } from "@/lib/family/schema";

const EPSILON = 0.005;

/**
 * True when the model gave exactly one allocation per person, picked a gift
 * from that person's list, covered its price, and stayed within the total.
 */
export function isValidAllocation(
  request: FamilyRequest,
  allocations: readonly FamilyAllocation[],
): boolean {
  if (allocations.length !== request.people.length) return false;
  let sum = 0;
  for (const person of request.people) {
    const matches = allocations.filter((a) => a.recipientName === person.name);
    const entry = matches[0];
    if (matches.length !== 1 || !entry) return false;
    const gift = person.gifts.find((g) => g.id === entry.giftId);
    if (!gift || entry.allocation + EPSILON < gift.price) return false;
    sum += entry.allocation;
  }
  return sum <= request.totalBudget + EPSILON;
}

/** The even split: each person gets the best gift their share covers. */
export function evenSplit(
  request: FamilyRequest,
  reason: (name: string, gift: string) => string,
): FamilyAllocation[] {
  const share =
    Math.floor((request.totalBudget / request.people.length) * 100) / 100;
  return request.people.flatMap((person) => {
    const affordable = person.gifts
      .filter((g) => g.price <= share)
      .sort((a, b) => b.price - a.price);
    const gift =
      affordable[0] ?? [...person.gifts].sort((a, b) => a.price - b.price)[0];
    if (!gift) return [];
    return [
      {
        recipientName: person.name,
        giftId: gift.id,
        allocation: share,
        reason: reason(person.name, gift.name),
      },
    ];
  });
}
