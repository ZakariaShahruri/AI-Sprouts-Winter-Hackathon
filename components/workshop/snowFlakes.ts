export type SnowFlake = {
  /** Left edge, percent of the viewport width. */
  left: number;
  /** Diameter in pixels. */
  size: number;
  /** Seconds for one fall. */
  duration: number;
  /** Negative delay so the sky is already full on first paint. */
  delay: number;
  /** Sideways drift in pixels over one fall. */
  drift: number;
  opacity: number;
};

export const FLAKE_COUNT = 36;

/** A fixed pseudo-random sequence, so server and client draw the same sky. */
function seeded(index: number, salt: number): number {
  const x = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/** The flakes for the snow layer: light, slow and spread across the width. */
export function makeSnowFlakes(count: number = FLAKE_COUNT): SnowFlake[] {
  return Array.from({ length: count }, (_, index) => {
    const duration = 14 + seeded(index, 2) * 12;
    return {
      left: round(((index + seeded(index, 1)) / count) * 100),
      size: round(2 + seeded(index, 3) * 4),
      duration: round(duration),
      delay: round(-seeded(index, 4) * duration),
      drift: round((seeded(index, 5) - 0.5) * 60),
      opacity: round(0.25 + seeded(index, 6) * 0.35),
    };
  });
}
