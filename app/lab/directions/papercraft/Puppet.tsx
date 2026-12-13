import type { MockElfId } from "../_shared/mock-content";
import { PAPER_ELF_COLOURS } from "./tokens";

type PuppetProps = {
  who: MockElfId | "santa";
  className?: string;
};

const SKIN = "#F0CFAE";
const INK = "#2B2118";
const KRAFT = "#C9A577";
const GOLD = "#C99A2E";
const SNOW = "#FFFBF2";

function Hat({ who }: { who: PuppetProps["who"] }) {
  switch (who) {
    case "bolt":
      return (
        <g>
          <path d="M30 58 Q60 26 90 58 Z" fill={PAPER_ELF_COLOURS.bolt} />
          <rect x="34" y="56" width="52" height="9" rx="2" fill={INK} />
          <circle cx="48" cy="60" r="9" fill={GOLD} />
          <circle cx="72" cy="60" r="9" fill={GOLD} />
          <circle cx="48" cy="60" r="5" fill={SNOW} />
          <circle cx="72" cy="60" r="5" fill={SNOW} />
        </g>
      );
    case "holly":
      return (
        <g>
          <circle cx="60" cy="40" r="13" fill="#7A4A2E" />
          <path d="M32 62 Q60 34 88 62 Z" fill="#7A4A2E" />
          <circle cx="44" cy="52" r="5" fill={PAPER_ELF_COLOURS.holly} />
          <circle cx="50" cy="48" r="4" fill="#2F6B4F" />
        </g>
      );
    case "jinx":
      return (
        <g>
          <path
            d="M30 62 L96 22 L104 34 L88 62 Z"
            fill={PAPER_ELF_COLOURS.jinx}
          />
          <rect x="28" y="56" width="62" height="10" rx="3" fill={GOLD} />
          <circle cx="104" cy="26" r="8" fill={GOLD} />
        </g>
      );
    case "santa":
      return (
        <g>
          <path d="M30 60 Q44 14 92 30 L80 60 Z" fill="#B5262F" />
          <rect x="26" y="54" width="68" height="12" rx="6" fill={SNOW} />
          <circle cx="94" cy="30" r="8" fill={SNOW} />
        </g>
      );
  }
}

function Body({ who }: { who: PuppetProps["who"] }) {
  const colour = who === "santa" ? "#B5262F" : PAPER_ELF_COLOURS[who];
  return (
    <g>
      <path d="M30 150 L40 104 L80 104 L90 150 Z" fill={colour} />
      {who === "holly" && (
        <path
          d="M38 102 L82 102 L80 112 L66 112 L68 136 L58 136 L56 112 L40 112 Z"
          fill={SNOW}
        />
      )}
      {who === "bolt" && (
        <rect x="72" y="112" width="20" height="26" fill={SNOW} />
      )}
      {who === "jinx" && <path d="M40 104 L60 120 L80 104 Z" fill={GOLD} />}
      {who === "santa" && (
        <rect x="34" y="128" width="52" height="8" fill={INK} />
      )}
    </g>
  );
}

// A paper puppet on a stick. Placeholder art until the real avatars land.
export function Puppet({ who, className }: PuppetProps) {
  const label =
    who === "santa" ? "Santa" : who[0]?.toUpperCase() + who.slice(1);
  return (
    <svg
      viewBox="0 0 120 200"
      role="img"
      aria-label={`${label}, paper puppet`}
      className={className}
    >
      <rect x="57" y="140" width="6" height="60" fill={KRAFT} />
      <Body who={who} />
      <path d="M30 74 L16 60 L34 66 Z" fill={SKIN} />
      <path d="M90 74 L104 60 L86 66 Z" fill={SKIN} />
      <circle cx="60" cy="78" r="28" fill={SKIN} />
      {who === "santa" && (
        <path
          d="M34 82 Q34 128 60 130 Q86 128 86 82 Q73 96 60 92 Q47 96 34 82 Z"
          fill={SNOW}
        />
      )}
      <circle cx="50" cy="78" r="3" fill={INK} />
      <circle cx="70" cy="78" r="3" fill={INK} />
      {who !== "santa" && (
        <path
          d="M52 90 Q60 96 68 90"
          stroke={INK}
          strokeWidth="2.5"
          fill="none"
          strokeLinecap="round"
        />
      )}
      <Hat who={who} />
    </svg>
  );
}
