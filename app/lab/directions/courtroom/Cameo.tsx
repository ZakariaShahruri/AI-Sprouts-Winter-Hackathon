import type { MockElfId } from "../_shared/mock-content";

type CameoProps = {
  who: MockElfId | "santa";
  className?: string;
};

const INK = "#1E1A16";

// Each hat or prop is the only thing telling the busts apart, the way a
// cut-paper silhouette portrait works.
const HEADWEAR: Record<CameoProps["who"], string> = {
  bolt: "M30 44 Q50 22 70 44 Z M28 46 h44 v6 h-44 Z M34 49 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 Z M54 49 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 Z",
  holly:
    "M50 18 a9 9 0 1 0 0.1 0 Z M29 48 Q34 26 50 26 Q66 26 71 48 Z M30 84 h40 l-4 10 h-32 Z",
  jinx: "M28 48 L78 16 L84 24 L70 48 Z M78 16 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 Z",
  santa:
    "M28 46 Q34 14 70 22 L72 46 Z M24 44 h52 v9 h-52 Z M30 58 Q30 92 50 94 Q70 92 70 58 Q60 66 50 64 Q40 66 30 58 Z",
};

// A cameo silhouette bust in an oval brass frame. Placeholder until the
// real avatars land.
export function Cameo({ who, className }: CameoProps) {
  const label =
    who === "santa" ? "Santa" : who[0]?.toUpperCase() + who.slice(1);
  return (
    <svg
      viewBox="0 0 100 120"
      role="img"
      aria-label={`${label}, silhouette portrait`}
      className={className}
    >
      <ellipse cx="50" cy="60" rx="47" ry="57" fill="#B8913A" />
      <ellipse cx="50" cy="60" rx="42" ry="52" fill="#F3ECD9" />
      <g fill={INK}>
        <path d="M22 108 Q22 82 50 80 Q78 82 78 108 Z" />
        <rect x="44" y="68" width="12" height="16" />
        <circle cx="50" cy="56" r="17" />
        <path d="M33 56 L20 46 L35 50 Z M67 56 L80 46 L65 50 Z" />
        <path d={HEADWEAR[who]} />
      </g>
    </svg>
  );
}
