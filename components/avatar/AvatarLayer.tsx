import type { ReactNode } from "react";

import type { VariantMap } from "./rig";

type VariantLayerProps = {
  name: string;
  variants: VariantMap;
  active: string | null;
  className?: string;
};

/**
 * Renders every variant of a layer and marks one active. CSS fades between
 * them, so a mood change cross-fades instead of snapping.
 */
export function VariantLayer({
  name,
  variants,
  active,
  className,
}: VariantLayerProps) {
  return (
    <g data-layer={name} className={className}>
      {Object.entries(variants).map(([variant, drawing]) => (
        <g
          key={variant}
          data-variant={variant}
          data-active={variant === active}
          className="avatar__variant"
        >
          {drawing}
        </g>
      ))}
    </g>
  );
}

export function StaticLayer({
  name,
  children,
}: {
  name: string;
  children: ReactNode;
}) {
  return <g data-layer={name}>{children}</g>;
}
