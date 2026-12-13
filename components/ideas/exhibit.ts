import { petitionCopy } from "@/components/workshop/petitionCopy";

/** "Exhibit A" for the first gift, "Exhibit B" for the second, and so on. */
export function exhibitLabel(index: number): string {
  return `${petitionCopy.exhibitLabel} ${String.fromCharCode(65 + index)}`;
}
