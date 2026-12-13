import { BUDGET_MAX, BUDGET_MIN } from "@/lib/schemas";

/**
 * Reads a typed budget as whole dollars, clamped to the schema limits.
 * Undefined when there are no digits. Cents and separators are ignored.
 */
export function parseBudget(text: string): number | undefined {
  const dollars = (text.split(".")[0] ?? "").replace(/\D/g, "");
  if (!dollars) return undefined;
  return Math.min(BUDGET_MAX, Math.max(BUDGET_MIN, Number(dollars)));
}
