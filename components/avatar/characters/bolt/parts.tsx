import type { RigParts } from "../../rig";

// Placeholder art for Bolt on a 120 x 120 grid. Shapes are rough on purpose:
// Stage 4 replaces the drawings, not the variant names.

const C = {
  evergreen: "#2F8F5B",
  evergreenDark: "#226B44",
  brass: "#B08D57",
  brassLight: "#E3C27A",
  skin: "#F1C7A1",
  hair: "#5B4636",
  ink: "#2B2B2B",
  mouth: "#7A2E2E",
  lens: "#9FD3E6",
  board: "#8A5A2B",
  paper: "#FFFDF5",
  pencil: "#F2B632",
  steam: "#E6E6E6",
  sweat: "#7FC4E8",
  blush: "#E0605A",
} as const;

const BROW = {
  stroke: C.hair,
  strokeWidth: 2,
  strokeLinecap: "round",
  fill: "none",
} as const;

const ARM = {
  stroke: C.evergreenDark,
  strokeWidth: 7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  fill: "none",
} as const;

function Hand({ x, y }: { x: number; y: number }) {
  return <circle cx={x} cy={y} r={3.6} fill={C.skin} />;
}

function Clipboard({
  x,
  y,
  rotate = 0,
}: {
  x: number;
  y: number;
  rotate?: number;
}) {
  // Drawn around its own centre so poses only need a position and an angle.
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <rect x={-9} y={-12} width={18} height={24} rx={2} fill={C.board} />
      <rect x={-7} y={-9} width={14} height={19} fill={C.paper} />
      <rect x={-4} y={-13.5} width={8} height={4} rx={1} fill={C.brass} />
      <path d="M-5 -4 H5 M-5 0 H5 M-5 4 H2" stroke="#9AA3A8" strokeWidth={1} />
    </g>
  );
}

function Eye({ x, y = 49, r = 2.4 }: { x: number; y?: number; r?: number }) {
  return <circle cx={x} cy={y} r={r} fill={C.ink} />;
}

function Lid({ x, y }: { x: number; y: number }) {
  return (
    <path
      d={`M${x - 3.2} ${y} H${x + 3.2}`}
      stroke={C.ink}
      strokeWidth={1.6}
      strokeLinecap="round"
    />
  );
}

export const BOLT_PARTS = {
  body: (
    <g>
      <ellipse cx={51} cy={117} rx={7} ry={3} fill={C.ink} />
      <ellipse cx={69} cy={117} rx={7} ry={3} fill={C.ink} />
      <path d="M40 116 L45 72 Q60 64 75 72 L80 116 Z" fill={C.evergreen} />
      <rect x={43} y={96} width={34} height={5} fill={C.brass} />
      <rect
        x={56}
        y={94.5}
        width={8}
        height={8}
        fill="none"
        stroke={C.brassLight}
        strokeWidth={1.5}
      />
      <polygon points="47,70 60,79 73,70 60,74" fill={C.brass} />
      <rect x={55} y={62} width={10} height={9} fill={C.skin} />
    </g>
  ),

  head: (
    <g>
      <polygon points="41,42 29,35 42,53" fill={C.skin} />
      <polygon points="79,42 91,35 78,53" fill={C.skin} />
      <circle cx={60} cy={46} r={20} fill={C.skin} />
      {/* pencil behind the ear */}
      <g transform="rotate(25 84 40)">
        <rect x={82.5} y={31} width={3} height={14} fill={C.pencil} />
        <polygon points="82.5,45 85.5,45 84,48.5" fill={C.hair} />
      </g>
      {/* hat */}
      <path
        d="M39 36 Q44 14 64 8 Q80 4 88 12 Q74 14 81 36 Z"
        fill={C.evergreen}
      />
      <circle cx={88} cy={12} r={3.5} fill={C.brassLight} />
      <rect x={38} y={33} width={44} height={5} rx={2} fill={C.evergreenDark} />
      {/* goggles pushed up on the forehead */}
      <rect x={40} y={35} width={40} height={3} fill={C.hair} />
      <circle
        cx={52}
        cy={36}
        r={5.5}
        fill={C.lens}
        stroke={C.brass}
        strokeWidth={2.5}
      />
      <circle
        cx={68}
        cy={36}
        r={5.5}
        fill={C.lens}
        stroke={C.brass}
        strokeWidth={2.5}
      />
    </g>
  ),

  eyes: {
    open: (
      <g>
        <Eye x={52} />
        <Eye x={68} />
      </g>
    ),
    squint: (
      <g>
        <ellipse cx={52} cy={49} rx={3} ry={0.9} fill={C.ink} />
        <Eye x={68} />
      </g>
    ),
    smug: (
      <g>
        <Eye x={53} y={50} r={2} />
        <Eye x={69} y={50} r={2} />
        <Lid x={52} y={48.4} />
        <Lid x={68} y={48.4} />
      </g>
    ),
    flat: (
      <g>
        <Eye x={52} y={50.5} r={1.6} />
        <Eye x={68} y={50.5} r={1.6} />
        <Lid x={52} y={49.4} />
        <Lid x={68} y={49.4} />
      </g>
    ),
    wide: (
      <g>
        <circle
          cx={52}
          cy={49}
          r={4}
          fill="#FFFFFF"
          stroke={C.ink}
          strokeWidth={1}
        />
        <circle
          cx={68}
          cy={49}
          r={4}
          fill="#FFFFFF"
          stroke={C.ink}
          strokeWidth={1}
        />
        <Eye x={52} r={1.3} />
        <Eye x={68} r={1.3} />
      </g>
    ),
    downcast: (
      <g fill="none" stroke={C.ink} strokeWidth={1.6} strokeLinecap="round">
        <path d="M49 51 Q52 48.5 55 51" />
        <path d="M65 51 Q68 48.5 71 51" />
      </g>
    ),
  },

  brows: {
    level: (
      <g {...BROW}>
        <path d="M49 43 H55" />
        <path d="M65 43 H71" />
      </g>
    ),
    furrowed: (
      <g {...BROW}>
        <path d="M49 42 L55 44" />
        <path d="M65 42.5 L71 41" />
      </g>
    ),
    "raised-one": (
      <g {...BROW}>
        <path d="M49 43.5 H55" />
        <path d="M65 41 Q68 38.5 71 40" />
      </g>
    ),
    low: (
      <g {...BROW}>
        <path d="M49 45.5 H55.5" />
        <path d="M64.5 45.5 H71" />
      </g>
    ),
    angry: (
      <g {...BROW} strokeWidth={2.4}>
        <path d="M48 40.5 L56 45" />
        <path d="M64 45 L72 40.5" />
      </g>
    ),
    sad: (
      <g {...BROW}>
        <path d="M49 44.5 L55 41.5" />
        <path d="M65 41.5 L71 44.5" />
      </g>
    ),
  },

  // Mouths are filled shapes, not lines, so the speaking flap (scaleY) reads.
  mouth: {
    neutral: (
      <rect x={56} y={56} width={8} height={2.6} rx={1.3} fill={C.mouth} />
    ),
    pursed: <ellipse cx={63} cy={57} rx={2} ry={1.8} fill={C.mouth} />,
    smirk: (
      <path d="M54 56.5 Q61 59 67 54.5 Q61 61.5 54 56.5 Z" fill={C.mouth} />
    ),
    flat: (
      <rect x={54} y={56.5} width={12} height={1.8} rx={0.9} fill={C.mouth} />
    ),
    shout: <ellipse cx={60} cy={58} rx={5} ry={4.5} fill={C.mouth} />,
    frown: <path d="M54 59.5 Q60 54 66 59.5 Q60 57 54 59.5 Z" fill={C.mouth} />,
  },

  arms: {
    holding: (
      <g>
        <path d="M47 75 L51 89" {...ARM} />
        <path d="M73 75 L69 89" {...ARM} />
        <Hand x={51} y={90} />
        <Hand x={69} y={90} />
      </g>
    ),
    "chin-tap": (
      <g>
        <path d="M47 75 L46 88" {...ARM} />
        <path d="M73 75 L84 84 L71 66" {...ARM} />
        <Hand x={46} y={89} />
        <Hand x={70} y={64} />
      </g>
    ),
    crossed: (
      <g>
        <path d="M47 75 L42 84 L72 86" {...ARM} />
        <path d="M73 75 L78 82 L48 84" {...ARM} />
        <Hand x={73} y={86} />
        <Hand x={47} y={84} />
      </g>
    ),
    "hip-and-hold": (
      <g>
        <path d="M47 75 L36 86 L44 96" {...ARM} />
        <path d="M73 75 L80 96" {...ARM} />
        <Hand x={44} y={96} />
        <Hand x={80} y={97} />
      </g>
    ),
    raised: (
      <g>
        <path d="M47 75 L35 58" {...ARM} />
        <path d="M73 75 L88 56" {...ARM} />
        <Hand x={34} y={56} />
        <Hand x={89} y={54} />
      </g>
    ),
    slumped: (
      <g>
        <path d="M47 75 L43 101" {...ARM} />
        <path d="M73 75 L77 101" {...ARM} />
        <Hand x={43} y={103} />
        <Hand x={77} y={103} />
      </g>
    ),
  },

  prop: {
    held: <Clipboard x={60} y={88} />,
    raised: <Clipboard x={42} y={84} rotate={-12} />,
    tucked: <Clipboard x={86} y={88} rotate={8} />,
    lowered: <Clipboard x={86} y={104} rotate={-10} />,
    waved: <Clipboard x={93} y={42} rotate={18} />,
    dropped: <Clipboard x={22} y={111} rotate={-80} />,
  },

  fx: {
    numbers: (
      <g
        className="avatar-fx-float"
        fill={C.brass}
        fontSize={9}
        fontWeight={700}
        fontFamily="ui-monospace, monospace"
      >
        <text x={94} y={26}>
          +
        </text>
        <text x={104} y={38}>
          ÷
        </text>
        <text x={96} y={50}>
          =
        </text>
      </g>
    ),
    sparkle: (
      <g className="avatar-fx-twinkle" fill={C.brassLight}>
        <path d="M98 18 L100 24 L106 26 L100 28 L98 34 L96 28 L90 26 L96 24 Z" />
        <path d="M108 38 L109 41 L112 42 L109 43 L108 46 L107 43 L104 42 L107 41 Z" />
      </g>
    ),
    dots: (
      <g className="avatar-fx-fade" fill={C.hair}>
        <circle cx={92} cy={24} r={1.8} />
        <circle cx={98} cy={24} r={1.8} />
        <circle cx={104} cy={24} r={1.8} />
      </g>
    ),
    steam: (
      <g>
        <ellipse cx={46} cy={55} rx={4} ry={2.2} fill={C.blush} opacity={0.5} />
        <ellipse cx={74} cy={55} rx={4} ry={2.2} fill={C.blush} opacity={0.5} />
        <g className="avatar-fx-rise" fill={C.steam}>
          <circle cx={30} cy={22} r={4} />
          <circle cx={26} cy={15} r={3} />
          <circle cx={98} cy={22} r={4} />
          <circle cx={102} cy={15} r={3} />
        </g>
      </g>
    ),
    sweat: (
      <path
        className="avatar-fx-drip"
        d="M84 42 Q88 49 84 51 Q80 49 84 42 Z"
        fill={C.sweat}
      />
    ),
  },
} satisfies RigParts;
