import type { RigParts } from "../../rig";

// Jinx on the same 120 x 120 grid as Bolt. Nothing about him is symmetric: a
// crooked hat flopping right with a bell, spiky hair, one long ear and one
// droopy one, a zigzag tunic, mismatched stockings and mismatched eyes.

const C = {
  violet: "#9D5CF0",
  violetDark: "#7A44C9",
  ink: "#5A2A7A",
  plate: "#2A1640",
  gold: "#E8B923",
  goldDark: "#B88A12",
  skin: "#F1C7A1",
  hair: "#D9622B",
  hairDark: "#8A3A1C",
  eye: "#2A1640",
  mouth: "#5A2A7A",
  tongue: "#E37B8E",
  white: "#FFFFFF",
  red: "#E0483A",
  redDark: "#A8302A",
  smoke: "#C9C2D6",
  cloud: "#8C86A0",
  rain: "#7FC4E8",
  scorch: "#6B5A55",
} as const;

const BROW = {
  stroke: C.hairDark,
  strokeWidth: 2.2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  fill: "none",
} as const;

const ARM = {
  stroke: C.violetDark,
  strokeWidth: 6.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  fill: "none",
} as const;

function Hand({ x, y }: { x: number; y: number }) {
  return <circle cx={x} cy={y} r={3.5} fill={C.skin} />;
}

function Firecracker({
  x,
  y,
  rotate = 0,
  lit = false,
}: {
  x: number;
  y: number;
  rotate?: number;
  lit?: boolean;
}) {
  // Drawn around its own centre so poses only need a position and an angle.
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <rect x={-3.5} y={-10} width={7} height={20} rx={1.5} fill={C.red} />
      <rect x={-3.5} y={-7} width={7} height={2} fill={C.gold} />
      <rect x={-3.5} y={5} width={7} height={2} fill={C.gold} />
      <rect x={-3.5} y={-1} width={7} height={1.4} fill={C.redDark} />
      <path
        d="M0 -10 Q3 -13 0 -15 Q-3 -17 0 -19"
        stroke={C.plate}
        strokeWidth={1.2}
        fill="none"
      />
      {lit ? (
        <path
          d="M0 -23 L1.2 -20.5 L4 -19.5 L1.2 -18.5 L0 -16 L-1.2 -18.5 L-4 -19.5 L-1.2 -20.5 Z"
          fill={C.gold}
        />
      ) : null}
    </g>
  );
}

function JackBox({
  x,
  y,
  rotate = 0,
  state,
}: {
  x: number;
  y: number;
  rotate?: number;
  state: "closed" | "popped" | "flopped";
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      {state === "popped" ? (
        <g>
          <path
            d="M0 -8 L-4 -11 L4 -14 L-4 -17 L4 -20 L0 -22"
            stroke={C.smoke}
            strokeWidth={1.4}
            fill="none"
          />
          <circle cx={0} cy={-26} r={5} fill={C.skin} />
          <path d="M-5 -28 L-8 -35 L-1 -30 L2 -36 L5 -28 Z" fill={C.red} />
          <circle cx={0} cy={-25} r={1.4} fill={C.red} />
          <circle cx={-2} cy={-27} r={0.7} fill={C.eye} />
          <circle cx={2} cy={-27} r={0.7} fill={C.eye} />
        </g>
      ) : null}
      {state === "flopped" ? (
        <g>
          <path
            d="M3 -8 Q6 -14 10 -12 Q13 -10 12 -6"
            stroke={C.smoke}
            strokeWidth={1.4}
            fill="none"
          />
          <circle cx={13} cy={-3} r={4.2} fill={C.skin} />
          <path d="M10 -6 L15 -10 L17 -4 Z" fill={C.red} />
          <path
            d="M11 -2 H13 M14.5 -2 H16.5"
            stroke={C.eye}
            strokeWidth={0.8}
          />
        </g>
      ) : null}
      <rect x={-8} y={-8} width={16} height={16} rx={1.5} fill={C.gold} />
      <path d="M0 -6 L6 0 L0 6 L-6 0 Z" fill={C.violet} />
      {state === "closed" ? (
        <rect x={-9} y={-10} width={18} height={3} rx={1} fill={C.goldDark} />
      ) : (
        <rect
          x={-9}
          y={-10}
          width={18}
          height={2.5}
          rx={1}
          fill={C.goldDark}
          transform="rotate(-50 -9 -8)"
        />
      )}
      <path
        d="M8 0 H12 V-4 H14"
        stroke={C.plate}
        strokeWidth={1.4}
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}

function Eye({ x, y = 49, r }: { x: number; y?: number; r: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={C.eye} />
      <circle cx={x + r * 0.35} cy={y - r * 0.4} r={r * 0.3} fill={C.white} />
    </g>
  );
}

function Starburst({ x, y, r }: { x: number; y: number; r: number }) {
  const points = Array.from({ length: 16 }, (_, i) => {
    const angle = (Math.PI * 2 * i) / 16;
    const radius = i % 2 === 0 ? r : r * 0.55;
    return `${(x + Math.cos(angle) * radius).toFixed(1)},${(y + Math.sin(angle) * radius).toFixed(1)}`;
  }).join(" ");
  return <polygon points={points} />;
}

export const JINX_PARTS = {
  body: (
    <g>
      {/* mismatched stockings and curly shoes */}
      <rect x={48} y={100} width={5} height={13} fill={C.gold} />
      <path
        d="M48 103 H53 M48 107 H53 M48 111 H53"
        stroke={C.violet}
        strokeWidth={2}
      />
      <rect x={67} y={100} width={5} height={13} fill={C.violet} />
      <path
        d="M53 112 Q44 113 40 111 Q38 107 42 108 Q46 112 53 110 Z"
        fill={C.ink}
      />
      <path
        d="M67 112 Q78 114 82 110 Q84 106 80 107 Q77 111 67 110 Z"
        fill={C.ink}
      />
      {/* zigzag tunic, leaning a touch */}
      <path
        d="M45 73 Q60 65 75 72 L80 101 L75 97 L71 104 L66 98 L61 105 L56 98 L51 104 L47 97 L41 102 Z"
        fill={C.violet}
      />
      <path d="M43 88 L78 85 L78.6 90 L43.5 93 Z" fill={C.gold} />
      <rect
        x={57}
        y={85}
        width={6}
        height={6}
        fill={C.plate}
        transform="rotate(-5 60 88)"
      />
      {/* collar points */}
      <polygon points="46,72 52,80 56,71" fill={C.gold} />
      <polygon points="64,71 68,80 75,71" fill={C.gold} />
      <circle cx={52} cy={80} r={1.4} fill={C.gold} />
      <circle cx={68} cy={80} r={1.4} fill={C.gold} />
      <rect x={55} y={62} width={10} height={9} fill={C.skin} />
    </g>
  ),

  head: (
    <g>
      {/* one long perky ear, one droopy */}
      <polygon points="42,44 20,30 42,54" fill={C.skin} />
      <polygon points="78,46 93,56 77,54" fill={C.skin} />
      {/* spiky hair poking out under the hat */}
      <polygon points="40,36 28,38 38,42 30,48 41,47 42,40" fill={C.hair} />
      <polygon points="79,37 92,40 81,43 88,48 78,47" fill={C.hair} />
      <circle cx={60} cy={47} r={19} fill={C.skin} />
      {/* scorch smudge */}
      <ellipse
        cx={73}
        cy={55}
        rx={2.6}
        ry={1.6}
        fill={C.scorch}
        opacity={0.55}
      />
      <circle cx={45} cy={55} r={0.8} fill={C.hairDark} opacity={0.6} />
      <circle cx={47.5} cy={56.5} r={0.8} fill={C.hairDark} opacity={0.6} />
      <circle cx={44} cy={57.5} r={0.8} fill={C.hairDark} opacity={0.6} />
      {/* crooked hat that flops right and ends in a bell */}
      <path
        d="M38 39 Q38 20 50 11 Q66 0 86 8 Q100 14 102 30 Q94 18 82 20 Q82 30 83 35 Z"
        fill={C.violet}
      />
      <path
        d="M52 12 Q64 6 82 11"
        stroke={C.violetDark}
        strokeWidth={1.4}
        fill="none"
      />
      <rect
        x={54}
        y={17}
        width={7}
        height={6}
        fill={C.gold}
        transform="rotate(-12 57 20)"
      />
      <path
        d="M54.5 18 l1 1 M60 17 l1 1 M55.5 22 l1 1"
        stroke={C.ink}
        strokeWidth={0.8}
      />
      <path d="M36 37 L84 32 L85 38 L37 43 Z" fill={C.gold} />
      <circle cx={102} cy={33} r={4.6} fill={C.gold} />
      <path d="M99 34 H105" stroke={C.goldDark} strokeWidth={1.2} />
      <circle cx={102} cy={35.5} r={1} fill={C.plate} />
    </g>
  ),

  eyes: {
    mismatched: (
      <g>
        <Eye x={52} r={3.3} />
        <Eye x={68} y={49.5} r={2} />
      </g>
    ),
    glee: (
      <g fill="none" stroke={C.eye} strokeWidth={1.9} strokeLinecap="round">
        <path d="M47.5 51 Q52 44.5 56.5 51" />
        <path d="M65 50.5 Q68 47 71 50.5" />
      </g>
    ),
    shifty: (
      <g>
        <circle cx={50.5} cy={50} r={2.6} fill={C.eye} />
        <circle cx={66.5} cy={50.2} r={2.1} fill={C.eye} />
        <path
          d="M47.5 48.4 H56 M64 48.6 H71"
          stroke={C.eye}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
      </g>
    ),
    glare: (
      <g>
        <ellipse cx={52} cy={49.5} rx={3.4} ry={1} fill={C.eye} />
        <circle
          cx={68}
          cy={49}
          r={3.8}
          fill={C.white}
          stroke={C.eye}
          strokeWidth={1}
        />
        <circle cx={68} cy={49} r={1.3} fill={C.eye} />
      </g>
    ),
    wild: (
      <g>
        <circle
          cx={52}
          cy={48.5}
          r={5}
          fill={C.white}
          stroke={C.eye}
          strokeWidth={1.1}
        />
        <circle
          cx={68.5}
          cy={49}
          r={3.8}
          fill={C.white}
          stroke={C.eye}
          strokeWidth={1.1}
        />
        <circle cx={52.5} cy={48} r={1.4} fill={C.eye} />
        <circle cx={68} cy={49.5} r={1.2} fill={C.eye} />
      </g>
    ),
    droopy: (
      <g>
        <path d="M48.5 50 A3.3 3.3 0 0 0 55.5 50 Z" fill={C.eye} />
        <path d="M65.5 50.5 A2.4 2.4 0 0 0 70.5 50.5 Z" fill={C.eye} />
        <path
          d="M48 50 H56 M65 50.5 H71"
          stroke={C.eye}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      </g>
    ),
  },

  // The left brow is the singed, wild one in every pose.
  brows: {
    wild: (
      <g {...BROW}>
        <path d="M48 41 L50 39 L52 41.5 L54 38.5 L56 41" />
        <path d="M65 44 H71" />
      </g>
    ),
    "up-high": (
      <g {...BROW}>
        <path d="M47.5 39.5 L50 37 L52 39.5 L54 36.5 L56.5 39" />
        <path d="M65 42 Q68 40 71 42" />
      </g>
    ),
    sly: (
      <g {...BROW}>
        <path d="M47.5 41 L50 40 L52 42 L54 41 L56.5 44" />
        <path d="M64.5 45 L71 42.5" />
      </g>
    ),
    cross: (
      <g {...BROW} strokeWidth={2.6}>
        <path d="M47 41 L50 42 L52 41 L56.5 45" />
        <path d="M64 41.5 L71.5 38.5" />
      </g>
    ),
    flared: (
      <g {...BROW} strokeWidth={2.6}>
        <path d="M46.5 39.5 L49 36 L51 39 L53 35 L55 38.5 L57 36" />
        <path d="M64 41 L67 38 L69.5 40.5 L72 37" />
      </g>
    ),
    sag: (
      <g {...BROW}>
        <path d="M48 44 L50 42.5 L52 44 L54 42 L56 42" />
        <path d="M65 42.5 L71 45" />
      </g>
    ),
  },

  // Mouths are filled shapes, not lines, so the speaking flap (scaleY) reads.
  mouth: {
    crooked: (
      <path d="M53 56.5 Q61 59 68 53.5 Q63 62 53 56.5 Z" fill={C.mouth} />
    ),
    laugh: (
      <g>
        <path
          d="M51.5 55 Q60 56.5 68.5 54.5 Q67.5 65.5 60 65.5 Q52.5 65.5 51.5 55 Z"
          fill={C.mouth}
        />
        <path
          d="M53 55.8 Q60 57.2 67 55.6 L66.6 57.6 Q60 58.8 53.4 57.6 Z"
          fill={C.white}
        />
        <ellipse cx={60} cy={63} rx={4} ry={2} fill={C.tongue} />
      </g>
    ),
    smirk: (
      <g>
        <path d="M54 56 Q63 58 70 52.5 Q66 61.5 54 56 Z" fill={C.mouth} />
        <path
          d="M57 56.6 L59 58 L61 56.9 L63 58 L65 56.3 L66.5 57"
          stroke={C.white}
          strokeWidth={1}
          fill="none"
        />
      </g>
    ),
    pout: (
      <path
        d="M56 58.5 Q58 55.5 60 57.5 Q62 55.5 64 58.5 Q60 61 56 58.5 Z"
        fill={C.mouth}
      />
    ),
    shout: (
      <g>
        <ellipse cx={60} cy={59.5} rx={6} ry={6} fill={C.mouth} />
        <path
          d="M55 56 Q60 54 65 56 L64.4 57.6 Q60 56.2 55.6 57.6 Z"
          fill={C.white}
        />
        <ellipse cx={60} cy={63} rx={3.6} ry={2} fill={C.tongue} />
      </g>
    ),
    sulk: (
      <path
        d="M54.5 60 Q57 56.5 60 57.5 Q63 56 66 59 Q63 61.8 60 61 Q57 62 54.5 60 Z"
        fill={C.mouth}
      />
    ),
  },

  arms: {
    "hip-and-hold": (
      <g>
        <path d="M46 75 L36 85 L43 94" {...ARM} />
        <path d="M74 75 L81 90" {...ARM} />
        <Hand x={43} y={94} />
        <Hand x={82} y={91} />
      </g>
    ),
    "both-up": (
      <g>
        <path d="M46 75 L33 62" {...ARM} />
        <path d="M74 75 L88 55" {...ARM} />
        <Hand x={31} y={60} />
        <Hand x={89} y={53} />
      </g>
    ),
    steeple: (
      <g>
        <path d="M46 75 L49 88 L57.5 82" {...ARM} />
        <path d="M74 75 L71 88 L62.5 82" {...ARM} />
        <Hand x={58} y={81} />
        <Hand x={62} y={81} />
      </g>
    ),
    crossed: (
      <g>
        <path d="M46 75 L41 82 L71 82" {...ARM} />
        <path d="M74 75 L79 80 L49 81" {...ARM} />
        <Hand x={72} y={82} />
        <Hand x={48} y={81} />
      </g>
    ),
    flail: (
      <g>
        <path d="M46 75 L32 72 L26 62" {...ARM} />
        <path d="M74 75 L86 58 L90 50" {...ARM} />
        <Hand x={25} y={60} />
        <Hand x={90} y={48} />
      </g>
    ),
    dangle: (
      <g>
        <path d="M46 75 L42 102" {...ARM} />
        <path d="M74 75 L78 102" {...ARM} />
        <Hand x={42} y={104} />
        <Hand x={78} y={104} />
      </g>
    ),
  },

  prop: {
    "cracker-side": <Firecracker x={84} y={86} rotate={18} />,
    "box-popped": <JackBox x={90} y={104} state="popped" />,
    "box-waiting": <JackBox x={94} y={104} state="closed" />,
    "cracker-tucked": <Firecracker x={84} y={78} rotate={-62} />,
    "cracker-lit": <Firecracker x={92} y={40} rotate={20} lit />,
    "box-flopped": <JackBox x={22} y={106} rotate={-6} state="flopped" />,
  },

  fx: {
    dings: (
      <g
        className="avatar-fx-float"
        fill={C.gold}
        fontWeight={800}
        fontFamily="system-ui, sans-serif"
      >
        <text x={8} y={30} fontSize={9} transform="rotate(-12 8 30)">
          ding!
        </text>
        <text x={98} y={14} fontSize={11}>
          ♪
        </text>
        <text x={108} y={24} fontSize={8}>
          ♪
        </text>
      </g>
    ),
    glint: (
      <g className="avatar-fx-twinkle" fill={C.gold}>
        <path d="M44 42 L45 45 L48 46 L45 47 L44 50 L43 47 L40 46 L43 45 Z" />
        <path d="M100 52 L101 55 L104 56 L101 57 L100 60 L99 57 L96 56 L99 55 Z" />
      </g>
    ),
    anger: (
      <g
        className="avatar-fx-fade"
        stroke={C.red}
        strokeWidth={2.2}
        strokeLinecap="round"
        fill="none"
      >
        <path d="M18 24 Q22 24 22 20" />
        <path d="M26 20 Q26 24 30 24" />
        <path d="M30 28 Q26 28 26 32" />
        <path d="M22 32 Q22 28 18 28" />
      </g>
    ),
    burst: (
      <g className="avatar-fx-twinkle">
        <g fill={C.gold}>
          <Starburst x={103} y={15} r={15} />
        </g>
        <g fill={C.red}>
          <Starburst x={103} y={15} r={9} />
        </g>
        <text
          x={103}
          y={18}
          fontSize={7}
          fontWeight={900}
          textAnchor="middle"
          fill={C.white}
          fontFamily="system-ui, sans-serif"
        >
          BANG
        </text>
        <circle cx={22} cy={30} r={4} fill={C.smoke} />
        <circle cx={16} cy={24} r={3} fill={C.smoke} />
      </g>
    ),
    raincloud: (
      <g className="avatar-fx-float">
        <g transform="translate(-12 -4)">
          <path
            d="M20 22 Q18 14 26 14 Q28 7 36 10 Q42 7 44 14 Q50 15 48 22 Z"
            fill={C.cloud}
          />
          <path
            d="M25 26 l-1.5 4 M33 26 l-1.5 4 M41 26 l-1.5 4"
            stroke={C.rain}
            strokeWidth={1.6}
            strokeLinecap="round"
          />
        </g>
      </g>
    ),
  },
} satisfies RigParts;
