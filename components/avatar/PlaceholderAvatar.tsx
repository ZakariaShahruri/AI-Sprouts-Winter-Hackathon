type PlaceholderAvatarProps = {
  label: string;
  initial: string;
  size: number;
  className: string;
};

/** Stand-in for characters not drawn yet, so callers never crash. */
export function PlaceholderAvatar({
  label,
  initial,
  size,
  className,
}: PlaceholderAvatarProps) {
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      role="img"
      aria-label={label}
      className={className}
      data-placeholder="true"
    >
      <g aria-hidden="true">
        <circle cx={60} cy={60} r={54} fill="#D9D4C7" />
        <text
          x={60}
          y={76}
          textAnchor="middle"
          fontSize={48}
          fontWeight={700}
          fill="#5B4636"
        >
          {initial}
        </text>
      </g>
    </svg>
  );
}
