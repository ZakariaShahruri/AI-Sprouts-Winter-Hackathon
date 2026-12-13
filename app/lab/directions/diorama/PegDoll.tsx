import type { MockElfId } from "../_shared/mock-content";
import { TOY_ELF_COLOURS, TOY_ELF_EDGES } from "./tokens";

type PegDollProps = {
  who: MockElfId | "santa";
  className?: string;
};

const FACE = "#F6D2B0";
const INK = "#2B211B";
const GOLD = "#F2B33D";
const WHITE = "#FFFFFF";
const PINE = "#D9A066";
const WALNUT = "#8A5A32";

function paint(who: PegDollProps["who"]) {
  if (who === "santa") return { fill: "#D7263D", edge: "#9C1A2C" };
  return { fill: TOY_ELF_COLOURS[who], edge: TOY_ELF_EDGES[who] };
}

function Topper({ who }: { who: PegDollProps["who"] }) {
  const { fill, edge } = paint(who);
  switch (who) {
    case "bolt":
      return (
        <g>
          <path d="M34 50 Q60 16 86 50 Z" fill={fill} />
          <rect x="34" y="46" width="52" height="12" rx="6" fill={INK} />
          <circle cx="49" cy="52" r="9" fill={GOLD} />
          <circle cx="71" cy="52" r="9" fill={GOLD} />
        </g>
      );
    case "holly":
      return (
        <g>
          <circle cx="60" cy="28" r="13" fill={WALNUT} />
          <path d="M33 58 Q36 26 60 26 Q84 26 87 58 Z" fill={WALNUT} />
        </g>
      );
    case "jinx":
      return (
        <g>
          <path d="M32 56 Q50 10 100 20 Q74 34 88 56 Z" fill={fill} />
          <rect x="30" y="50" width="60" height="12" rx="6" fill={edge} />
          <circle cx="102" cy="22" r="9" fill={GOLD} />
        </g>
      );
    case "santa":
      return (
        <g>
          <path d="M32 56 Q40 8 92 22 L84 56 Z" fill={fill} />
          <rect x="28" y="48" width="64" height="14" rx="7" fill={WHITE} />
          <circle cx="94" cy="22" r="9" fill={WHITE} />
        </g>
      );
  }
}

// A turned wooden peg doll on a round base. Placeholder art until the real
// avatars land.
export function PegDoll({ who, className }: PegDollProps) {
  const { fill, edge } = paint(who);
  const label =
    who === "santa" ? "Santa" : who[0]?.toUpperCase() + who.slice(1);
  return (
    <svg
      viewBox="0 0 120 200"
      role="img"
      aria-label={`${label}, wooden peg doll`}
      className={className}
    >
      <ellipse cx="60" cy="186" rx="44" ry="12" fill={WALNUT} />
      <ellipse cx="60" cy="180" rx="44" ry="12" fill={PINE} />
      <path d="M30 178 Q28 120 44 96 L76 96 Q92 120 90 178 Z" fill={edge} />
      <path d="M30 174 Q28 118 44 94 L76 94 Q92 118 90 174 Z" fill={fill} />
      {who === "holly" && (
        <path
          d="M40 98 L80 98 L80 110 L70 110 L72 140 L60 140 L60 110 L40 110 Z"
          fill={WHITE}
        />
      )}
      {who === "bolt" && (
        <rect x="64" y="118" width="22" height="30" rx="4" fill={WHITE} />
      )}
      {who === "jinx" && <circle cx="60" cy="112" r="7" fill={GOLD} />}
      {who === "santa" && (
        <rect x="30" y="140" width="60" height="10" fill={INK} />
      )}
      <circle cx="60" cy="68" r="30" fill={FACE} />
      {who === "santa" && (
        <path
          d="M32 72 Q32 118 60 120 Q88 118 88 72 Q76 86 60 84 Q44 86 32 72 Z"
          fill={WHITE}
        />
      )}
      <circle cx="49" cy="70" r="4" fill={INK} />
      <circle cx="71" cy="70" r="4" fill={INK} />
      <circle cx="42" cy="80" r="5" fill="#F2A08F" />
      <circle cx="78" cy="80" r="5" fill="#F2A08F" />
      <Topper who={who} />
    </svg>
  );
}
