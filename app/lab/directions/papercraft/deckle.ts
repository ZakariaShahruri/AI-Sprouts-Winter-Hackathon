// Builds a clip-path polygon with ragged edges, like hand-torn paper.
// Deterministic per seed so server and client render the same shape.

type DeckleOptions = {
  /** Points along each horizontal edge. */
  teeth?: number;
  /** Points along each vertical edge. */
  sideTeeth?: number;
  /** Deepest tear, in pixels. */
  depth?: number;
};

function seededRandom(seed: number): () => number {
  let state = Math.abs(Math.floor(seed)) % 233280 || 1;
  return () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };
}

const pct = (value: number) => `${Number(value.toFixed(2))}%`;
const px = (value: number) => `${Number(value.toFixed(1))}px`;

export function deckle(
  seed: number,
  { teeth = 26, sideTeeth = 8, depth = 6 }: DeckleOptions = {},
): string {
  const random = seededRandom(seed);
  const tear = () => random() * depth;
  const points: string[] = [];

  for (let i = 0; i <= teeth; i += 1) {
    points.push(`${pct((i / teeth) * 100)} ${px(tear())}`);
  }
  for (let i = 1; i < sideTeeth; i += 1) {
    points.push(`calc(100% - ${px(tear())}) ${pct((i / sideTeeth) * 100)}`);
  }
  for (let i = teeth; i >= 0; i -= 1) {
    points.push(`${pct((i / teeth) * 100)} calc(100% - ${px(tear())})`);
  }
  for (let i = sideTeeth - 1; i >= 1; i -= 1) {
    points.push(`${px(tear())} ${pct((i / sideTeeth) * 100)}`);
  }

  return `polygon(${points.join(", ")})`;
}
