import { CHARACTER_COLORS } from "@/lib/tokens";

import type { RigParts } from "../../rig";

// Santa as the Hon. S. Claus, presiding, on a 120 x 120 grid. He sits in a
// high-backed chair in a red judge's robe with white trim and a jabot. The
// gavel is a candy cane one and lives only in the `prop` layer, so the strike
// animation can wrap it on its own.

const PALETTE = CHARACTER_COLORS.santa;

const C = {
  robe: PALETTE.figure,
  robeShade: "#C2242D",
  robeDeep: PALETTE.ink,
  chair: PALETTE.plate,
  chairEdge: "#6A1422",
  gold: PALETTE.accent,
  goldDeep: "#B8913A",
  fur: "#FFFFFF",
  furShade: "#E4DDD2",
  skin: "#F7D2B5",
  skinShade: "#EDB997",
  cheek: "#F0828A",
  nose: "#EE9585",
  eye: "#2A1B16",
  mouth: "#7A1020",
  tongue: "#E8707C",
  lens: "#DDEFF5",
  wood: "#8A5A2B",
  woodDark: "#5E3B1C",
} as const;

const SLEEVE = {
  stroke: C.robeShade,
  strokeWidth: 10,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  fill: "none",
} as const;

const BROW_SHADOW = {
  stroke: C.furShade,
  strokeWidth: 4.2,
  strokeLinecap: "round",
  fill: "none",
} as const;

const BROW = {
  stroke: C.fur,
  strokeWidth: 3,
  strokeLinecap: "round",
  fill: "none",
} as const;

const EYE_LINE = {
  stroke: C.eye,
  strokeWidth: 1.7,
  strokeLinecap: "round",
  fill: "none",
} as const;

/** White fur cuff and a mitten hand at the end of a sleeve. */
function Hand({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={4.2} fill={C.skin} />
      <path
        d={`M${x - 2.2} ${y - 1} Q${x} ${y + 1.6} ${x + 2.2} ${y - 1}`}
        stroke={C.skinShade}
        strokeWidth={0.9}
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}

function Cuff({ x, y }: { x: number; y: number }) {
  return <circle cx={x} cy={y} r={4.6} fill={C.fur} />;
}

function Arm({
  d,
  cuff,
  hand,
}: {
  d: string;
  cuff: [number, number];
  hand: [number, number];
}) {
  return (
    <g>
      <path d={d} {...SLEEVE} />
      <Cuff x={cuff[0]} y={cuff[1]} />
      <Hand x={hand[0]} y={hand[1]} />
    </g>
  );
}

/**
 * A candy cane gavel drawn around the grip, handle pointing up at rotate 0,
 * so a pose only needs the hand position and an angle.
 */
function Gavel({ x, y, rotate }: { x: number; y: number; rotate: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <rect x={-1.7} y={-19} width={3.4} height={25} rx={1.5} fill={C.wood} />
      <rect x={-2.2} y={-19.5} width={4.4} height={2.4} fill={C.goldDeep} />
      <rect x={-10} y={-27.5} width={20} height={9} rx={2.5} fill={C.fur} />
      <g fill={C.robe}>
        <polygon points="-6.5,-27.5 -3.3,-27.5 -5.6,-18.5 -8.8,-18.5" />
        <polygon points="-0.8,-27.5 2.4,-27.5 0.1,-18.5 -3.1,-18.5" />
        <polygon points="4.9,-27.5 8.1,-27.5 5.8,-18.5 2.6,-18.5" />
      </g>
      <rect x={-10} y={-27.5} width={2} height={9} rx={1} fill={C.gold} />
      <rect x={8} y={-27.5} width={2} height={9} rx={1} fill={C.gold} />
    </g>
  );
}

function Brows({ left, right }: { left: string; right: string }) {
  return (
    <g>
      <path d={left} {...BROW_SHADOW} />
      <path d={right} {...BROW_SHADOW} />
      <path d={left} {...BROW} />
      <path d={right} {...BROW} />
    </g>
  );
}

/** Puffs along the outer edge of the beard make it a cloud, not a bib. */
const BEARD_PUFFS: readonly [number, number, number][] = [
  [42, 57, 5.5],
  [42, 67, 5.5],
  [46, 77, 6],
  [53, 85, 6],
  [60, 88, 6],
  [67, 85, 6],
  [74, 77, 6],
  [78, 67, 5.5],
  [78, 57, 5.5],
];

const BEARD_PATH =
  "M44 43 Q39 56 42 68 Q46 82 60 90 Q74 82 78 68 Q81 56 76 43 Q76 54 70 57 Q60 60 50 57 Q44 54 44 43 Z";

function Beard() {
  return (
    <g>
      <g fill={C.furShade} transform="translate(0.8 1.6)">
        <path d={BEARD_PATH} />
        {BEARD_PUFFS.map(([cx, cy, r]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
        ))}
      </g>
      <g fill={C.fur}>
        <path d={BEARD_PATH} />
        {BEARD_PUFFS.map(([cx, cy, r]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
        ))}
      </g>
      <g stroke={C.furShade} strokeWidth={1} strokeLinecap="round" fill="none">
        <path d="M47 66 Q49 71 47 75" />
        <path d="M53 72 Q55 77 53 82" />
        <path d="M60 74 Q62 79 60 84" />
        <path d="M67 72 Q65 77 67 82" />
        <path d="M73 66 Q71 71 73 75" />
      </g>
    </g>
  );
}

export const SANTA_PARTS = {
  body: (
    <g>
      {/* high-backed judge's chair */}
      <path d="M24 120 V42 Q24 16 60 12 Q96 16 96 42 V120 Z" fill={C.chair} />
      <path
        d="M29 120 V43 Q29 21 60 17 Q91 21 91 43 V120"
        fill="none"
        stroke={C.chairEdge}
        strokeWidth={2}
      />
      <path
        d="M24 42 Q24 16 60 12 Q96 16 96 42"
        fill="none"
        stroke={C.gold}
        strokeWidth={2}
      />
      <circle cx={60} cy={12} r={3.2} fill={C.gold} />
      {/* sound block for the gavel */}
      <rect x={88} y={110} width={24} height={7} rx={2} fill={C.woodDark} />
      <rect x={88} y={110} width={24} height={2.4} rx={1.2} fill={C.wood} />
      {/* robe */}
      <path
        d="M27 120 Q27 92 39 80 Q49 72 60 72 Q71 72 81 80 Q93 92 93 120 Z"
        fill={C.robe}
      />
      <g
        stroke={C.robeShade}
        strokeWidth={1.6}
        strokeLinecap="round"
        fill="none"
      >
        <path d="M38 98 Q36 109 38 120" />
        <path d="M46 102 Q45 111 46 120" />
        <path d="M74 102 Q75 111 74 120" />
        <path d="M82 98 Q84 109 82 120" />
      </g>
      {/* white trim: collar, front and hem */}
      <path
        d="M38 81 Q60 94 82 81"
        stroke={C.fur}
        strokeWidth={6}
        strokeLinecap="round"
        fill="none"
      />
      <rect x={55.5} y={94} width={9} height={26} fill={C.fur} />
      <rect x={27} y={115} width={66} height={5} fill={C.fur} />
      <circle cx={60} cy={104} r={1.4} fill={C.goldDeep} />
      <circle cx={60} cy={110} r={1.4} fill={C.goldDeep} />
      {/* jabot, peeking out under the beard */}
      <path
        d="M53 87 Q60 92 67 87 Q68 95 60 98 Q52 95 53 87 Z"
        fill={C.fur}
        stroke={C.furShade}
        strokeWidth={0.9}
      />
      <path
        d="M54.5 93 Q60 96.5 65.5 93"
        stroke={C.furShade}
        strokeWidth={0.9}
        fill="none"
      />
    </g>
  ),

  head: (
    <g>
      <ellipse cx={60} cy={46} rx={15} ry={16} fill={C.skin} />
      <Beard />
      <ellipse
        cx={48.5}
        cy={52}
        rx={4}
        ry={2.6}
        fill={C.cheek}
        opacity={0.75}
      />
      <ellipse
        cx={71.5}
        cy={52}
        rx={4}
        ry={2.6}
        fill={C.cheek}
        opacity={0.75}
      />
      {/* moustache */}
      <g fill={C.fur} stroke={C.furShade} strokeWidth={0.7}>
        <path d="M60 55 Q53 51.5 47 55.5 Q44.5 60 49 60 Q55 61 60 57.5 Z" />
        <path d="M60 55 Q67 51.5 73 55.5 Q75.5 60 71 60 Q65 61 60 57.5 Z" />
      </g>
      <circle cx={60} cy={52.5} r={3.4} fill={C.nose} />
      <circle cx={58.9} cy={51.4} r={0.9} fill={C.fur} opacity={0.7} />
      {/* half-moon spectacles, low on the nose so he looks over them */}
      <g stroke={C.goldDeep} strokeWidth={1.1} strokeLinejoin="round">
        <path
          d="M47.5 48.5 H57 Q57 53 52.2 53 Q47.5 53 47.5 48.5 Z"
          fill={C.lens}
          fillOpacity={0.45}
        />
        <path
          d="M63 48.5 H72.5 Q72.5 53 67.8 53 Q63 53 63 48.5 Z"
          fill={C.lens}
          fillOpacity={0.45}
        />
        <path d="M57 49 Q60 47.4 63 49" fill="none" />
        <path d="M47.5 48.8 L45 46.5 M72.5 48.8 L75 46.5" fill="none" />
      </g>
      {/* white hair at the temples */}
      <g fill={C.fur}>
        <circle cx={44.5} cy={39} r={4} />
        <circle cx={43.5} cy={45} r={3.6} />
        <circle cx={75.5} cy={39} r={4} />
        <circle cx={76.5} cy={45} r={3.6} />
      </g>
      {/* hat, flopping away from the gavel side */}
      <path
        d="M75 31 Q72 11 55 8 Q37 7 27 23 Q36 17 44 19.5 Q43 26 45 31 Z"
        fill={C.robe}
      />
      <path
        d="M66 30 Q66 17 55 12"
        stroke={C.robeShade}
        strokeWidth={1.6}
        strokeLinecap="round"
        fill="none"
      />
      <rect x={42} y={27} width={36} height={8} rx={4} fill={C.fur} />
      <path
        d="M45 33 H75"
        stroke={C.furShade}
        strokeWidth={1}
        strokeLinecap="round"
      />
      <circle cx={27} cy={24} r={4.6} fill={C.fur} />
    </g>
  ),

  eyes: {
    // Looking up and away, thinking it over.
    up: (
      <g>
        <ellipse cx={53} cy={44.5} rx={2.6} ry={3} fill={C.fur} />
        <ellipse cx={67} cy={44.5} rx={2.6} ry={3} fill={C.fur} />
        <circle cx={53.8} cy={43} r={1.6} fill={C.eye} />
        <circle cx={67.8} cy={43} r={1.6} fill={C.eye} />
      </g>
    ),
    // Twinkling, with the cheeks pushing the lower lids up.
    merry: (
      <g>
        <ellipse cx={53} cy={44.3} rx={1.8} ry={2} fill={C.eye} />
        <ellipse cx={67} cy={44.3} rx={1.8} ry={2} fill={C.eye} />
        <circle cx={53.6} cy={43.5} r={0.6} fill={C.fur} />
        <circle cx={67.6} cy={43.5} r={0.6} fill={C.fur} />
        <path d="M50.3 46.6 Q53 45.2 55.7 46.6" {...EYE_LINE} />
        <path d="M64.3 46.6 Q67 45.2 69.7 46.6" {...EYE_LINE} />
      </g>
    ),
    // Shut tight with joy, with laugh lines at the corners.
    "closed-joy": (
      <g>
        <path d="M50 45.8 Q53 41.8 56 45.8" {...EYE_LINE} strokeWidth={2} />
        <path d="M64 45.8 Q67 41.8 70 45.8" {...EYE_LINE} strokeWidth={2} />
        <path
          d="M47.4 44 L45.8 43 M47.4 46 L45.8 46.4 M72.6 44 L74.2 43 M72.6 46 L74.2 46.4"
          {...EYE_LINE}
          strokeWidth={0.9}
        />
      </g>
    ),
    // Level and a little narrowed, but the twinkle stays.
    steady: (
      <g>
        <ellipse cx={53} cy={45} rx={1.8} ry={1.8} fill={C.eye} />
        <ellipse cx={67} cy={45} rx={1.8} ry={1.8} fill={C.eye} />
        <circle cx={53.6} cy={44.4} r={0.55} fill={C.fur} />
        <circle cx={67.6} cy={44.4} r={0.55} fill={C.fur} />
        <path d="M50.4 43 L55.8 43.8" {...EYE_LINE} strokeWidth={1.2} />
        <path d="M64.2 43.8 L69.6 43" {...EYE_LINE} strokeWidth={1.2} />
      </g>
    ),
  },

  brows: {
    lifted: (
      <Brows left="M49 39 Q53 35.6 57 38.2" right="M63 38.2 Q67 35.6 71 39" />
    ),
    soft: (
      <Brows
        left="M49 39.6 Q53 37.8 57 39.4"
        right="M63 39.4 Q67 37.8 71 39.6"
      />
    ),
    arched: (
      <Brows
        left="M48.5 38.6 Q53 34.4 57.5 37.4"
        right="M62.5 37.4 Q67 34.4 71.5 38.6"
      />
    ),
    knit: (
      <Brows
        left="M48.5 38.6 Q53 38.4 57 40.4"
        right="M63 40.4 Q67 38.4 71.5 38.6"
      />
    ),
  },

  // Filled shapes, not lines, so the speaking flap (scaleY) reads.
  mouth: {
    hmm: <ellipse cx={60} cy={62.6} rx={2.6} ry={1.5} fill={C.mouth} />,
    chuckle: (
      <g>
        <path
          d="M54 61 Q60 62.2 66 61 Q64.5 67.5 60 67.5 Q55.5 67.5 54 61 Z"
          fill={C.mouth}
        />
        <ellipse cx={60} cy={65.8} rx={2.4} ry={1.1} fill={C.tongue} />
      </g>
    ),
    laugh: (
      <g>
        <path
          d="M52 60.5 Q60 62.2 68 60.5 Q67 70.5 60 70.5 Q53 70.5 52 60.5 Z"
          fill={C.mouth}
        />
        <path
          d="M53.4 61.2 Q60 62.6 66.6 61.2 L66.2 62.8 Q60 64 53.8 62.8 Z"
          fill={C.fur}
        />
        <ellipse cx={60} cy={68} rx={3.4} ry={1.7} fill={C.tongue} />
      </g>
    ),
    firm: (
      <path
        d="M54 62.6 Q60 60.8 66 62.6 L65.6 64.2 Q60 62.8 54.4 64.2 Z"
        fill={C.mouth}
      />
    ),
  },

  // Sleeves are drawn over the prop so the hands can hold the gavel.
  arms: {
    // Left hand in his lap; the right forearm and hand stroking the beard
    // sit in the `beard-hand` fx, because the beard is drawn over this layer.
    "lap-and-beard": (
      <g>
        <Arm d="M40 84 Q31 96 43 104" cuff={[44, 104]} hand={[48, 104]} />
        <path d="M80 84 Q90 92 87 100" {...SLEEVE} />
      </g>
    ),
    belly: (
      <g>
        <Arm d="M40 84 Q32 98 45 100" cuff={[46, 100]} hand={[50, 99]} />
        <Arm d="M80 84 Q88 98 75 100" cuff={[74, 100]} hand={[70, 99]} />
      </g>
    ),
    "gavel-up": (
      <g>
        <Arm d="M40 84 Q27 82 23 69" cuff={[23, 68]} hand={[22, 63]} />
        <Arm d="M80 84 Q95 78 98 62" cuff={[98, 61]} hand={[98, 56]} />
      </g>
    ),
    "gavel-ready": (
      <g>
        <Arm d="M40 84 Q32 98 44 103" cuff={[45, 103]} hand={[49, 103]} />
        <Arm d="M80 84 Q94 88 91 78" cuff={[91, 77]} hand={[91, 72]} />
      </g>
    ),
  },

  prop: {
    resting: <Gavel x={88} y={106} rotate={78} />,
    raised: <Gavel x={98} y={57} rotate={12} />,
    ready: <Gavel x={91} y={73} rotate={22} />,
  },

  fx: {
    "beard-hand": (
      <g>
        <path d="M87 100 Q82 92 75 87" {...SLEEVE} />
        <Cuff x={75} y={87} />
        <circle cx={71} cy={83} r={4.4} fill={C.skin} />
        <path
          d="M68.4 80.6 Q70 79 72 80.4 M67.6 83 Q69.4 81.6 71.4 83"
          stroke={C.skinShade}
          strokeWidth={0.9}
          strokeLinecap="round"
          fill="none"
        />
      </g>
    ),
    chuckle: (
      <g
        className="avatar-fx-twinkle"
        stroke={C.gold}
        strokeWidth={1.8}
        strokeLinecap="round"
        fill="none"
      >
        <path d="M33 46 Q30 50 33 54" />
        <path d="M28 44 Q24 50 28 56" />
        <path d="M87 46 Q90 50 87 54" />
        <path d="M92 44 Q96 50 92 56" />
      </g>
    ),
    sparkle: (
      <g className="avatar-fx-twinkle" fill={C.gold}>
        <path d="M108 20 L110 26 L116 28 L110 30 L108 36 L106 30 L100 28 L106 26 Z" />
        <path d="M86 18 L87 21 L90 22 L87 23 L86 26 L85 23 L82 22 L85 21 Z" />
        <path d="M112 46 L113 49 L116 50 L113 51 L112 54 L111 51 L108 50 L111 49 Z" />
        <path d="M14 52 L15 55 L18 56 L15 57 L14 60 L13 57 L10 56 L13 55 Z" />
      </g>
    ),
  },
} satisfies RigParts;
