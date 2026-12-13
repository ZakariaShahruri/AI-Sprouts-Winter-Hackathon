import type { GiftCategory } from "@/lib/schemas";

const PATHS: Record<GiftCategory, string> = {
  useful: "M30 90 L30 50 L60 30 L90 50 L90 90 Z M52 90 L52 66 L68 66 L68 90",
  meaningful:
    "M60 95 C20 65 25 30 48 32 C56 33 60 40 60 40 C60 40 64 33 72 32 C95 30 100 65 60 95 Z",
  wild: "M60 20 L70 48 L100 48 L76 66 L85 95 L60 78 L35 95 L44 66 L20 48 L50 48 Z",
};

/** The fallback doodle: a simple icon per gift category. */
export function CategoryIcon({ category }: { category: GiftCategory }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className="size-full"
      fill="none"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[category]} />
    </svg>
  );
}
