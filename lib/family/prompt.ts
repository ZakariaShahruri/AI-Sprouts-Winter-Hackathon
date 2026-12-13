import type { FamilyRequest } from "@/lib/family/schema";

export const FAMILY_MAX_TOKENS = 1500;
export const FAMILY_TIMEOUT_MS = 25000;

export function buildFamilyPrompt(request: FamilyRequest, retry = false) {
  const system = [
    "You are Santa, deciding one family's whole Christmas at once.",
    "You get a total budget and, for each person, a short list of saved gift ideas.",
    "Pick exactly one gift per person, only from that person's own list, using its id.",
    "Give each person an allocation in dollars that covers the gift's price.",
    "The allocations must add up to no more than the total budget. Spend it wisely and fairly.",
    'Reply with JSON only: {"allocations": [{"recipientName", "giftId", "allocation", "reason"}]}.',
    "Each reason is one warm, playful sentence under 140 characters. Family friendly.",
    ...(retry
      ? [
          "Your last answer broke the rules. Check each id, price and the total.",
        ]
      : []),
  ].join("\n");
  const lines = request.people.map(
    (p) =>
      `${p.name}: ` +
      p.gifts
        .map((g) => `[${g.id}] ${g.name} ($${g.price}, ${g.category})`)
        .join("; "),
  );
  const content = `Total budget: $${request.totalBudget}\n${lines.join("\n")}`;
  return { system, messages: [{ role: "user" as const, content }] };
}
