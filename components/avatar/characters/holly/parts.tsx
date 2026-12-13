import type { RigParts } from "../../rig";

// Holly on the same 120 x 120 grid as Bolt. Her silhouette is all curves: a
// round knitted beanie with a big pom-pom, hair buns, a bell-shaped dress and
// a long scarf. Bolt is square and tidy; Holly is soft and round.

const C = {
  cranberry: "#D9496F",
  cranberryDark: "#B23A5C",
  ink: "#8E2433",
  plate: "#561422",
  cream: "#F3ECD9",
  creamShade: "#DCCFB2",
  skin: "#F1C7A1",
  hair: "#7A3B2E",
  hairLight: "#9A5240",
  eye: "#3B2422",
  mouth: "#8E2433",
  tongue: "#E37B8E",
  blush: "#E8768A",
  white: "#FFFFFF",
  gold: "#E8B923",
  tear: "#7FC4E8",
  boot: "#561422",
} as const;

const BROW = {
  stroke: C.hair,
  strokeWidth: 2,
  strokeLinecap: "round",
  fill: "none",
} as const;

const ARM = {
  stroke: C.cranberryDark,
  strokeWidth: 7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  fill: "none",
} as const;

function Hand({ x, y }: { x: number; y: number }) {
  return <circle cx={x} cy={y} r={3.8} fill={C.skin} />;
}

function Heart({
  x,
  y,
  s = 1,
  fill = C.cranberry,
}: {
  x: number;
  y: number;
  s?: number;
  fill?: string;
}) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M0 3 C-5 -1 -3.5 -5.5 0 -2.5 C3.5 -5.5 5 -1 0 3 Z"
      fill={fill}
    />
  );
}

function Album({
  x,
  y,
  rotate = 0,
  open = false,
}: {
  x: number;
  y: number;
  rotate?: number;
  open?: boolean;
}) {
  // Drawn around its own centre so poses only need a position and an angle.
  if (open) {
    return (
      <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
        <rect x={-17} y={-10} width={34} height={20} rx={2} fill={C.ink} />
        <rect x={-15.5} y={-8.5} width={15} height={17} fill={C.cream} />
        <rect x={0.5} y={-8.5} width={15} height={17} fill={C.cream} />
        <rect x={-13} y={-6} width={10} height={8} fill={C.creamShade} />
        <rect x={3} y={-6} width={10} height={8} fill={C.creamShade} />
        <circle cx={-8} cy={-3} r={2} fill={C.hairLight} />
        <circle cx={8} cy={-3} r={2} fill={C.tear} />
        <path d="M-12 5 H-4 M4 5 H12" stroke={C.creamShade} strokeWidth={1} />
        <path d="M0 -9 V9" stroke={C.plate} strokeWidth={1} />
      </g>
    );
  }
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <rect x={-10} y={-12} width={20} height={24} rx={2} fill={C.ink} />
      <rect x={8} y={-11} width={2.5} height={22} fill={C.cream} />
      <rect x={-6} y={-8} width={12} height={10} rx={1} fill={C.cream} />
      <Heart x={0} y={-3} s={0.9} />
      <path d="M-6 6 H6" stroke={C.gold} strokeWidth={1.4} />
    </g>
  );
}

function Teacup({
  x,
  y,
  rotate = 0,
  steam = true,
}: {
  x: number;
  y: number;
  rotate?: number;
  steam?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      {steam ? (
        <path
          d="M-2 -9 Q-4 -12 -2 -15 M2 -9 Q0 -12 2 -15"
          stroke={C.cream}
          strokeWidth={1.4}
          strokeLinecap="round"
          fill="none"
        />
      ) : null}
      <ellipse cx={0} cy={5} rx={9} ry={2} fill={C.creamShade} />
      <path
        d="M6 -3 Q11 -3 10 1 Q9 4 5 3"
        stroke={C.cream}
        strokeWidth={1.8}
        fill="none"
      />
      <path d="M-7 -6 H7 Q7 4 0 4.5 Q-7 4 -7 -6 Z" fill={C.cream} />
      <rect x={-7} y={-4} width={14} height={2} fill={C.cranberry} />
      <ellipse cx={0} cy={-6} rx={7} ry={1.6} fill="#A8693F" />
    </g>
  );
}

function Eye({ x, y = 49, r = 2.6 }: { x: number; y?: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={C.eye} />
      <circle cx={x + r * 0.35} cy={y - r * 0.4} r={r * 0.35} fill={C.white} />
    </g>
  );
}

function Lash({ x, y, dir }: { x: number; y: number; dir: 1 | -1 }) {
  return (
    <path
      d={`M${x} ${y} l${2.2 * dir} -1.6`}
      stroke={C.eye}
      strokeWidth={1.2}
      strokeLinecap="round"
    />
  );
}

export const HOLLY_PARTS = {
  body: (
    <g>
      {/* boots */}
      <ellipse cx={51} cy={116} rx={7.5} ry={3.5} fill={C.boot} />
      <ellipse cx={69} cy={116} rx={7.5} ry={3.5} fill={C.boot} />
      {/* bell-shaped dress */}
      <path
        d="M34 114 Q33 88 44 76 Q60 66 76 76 Q87 88 86 114 Q60 119 34 114 Z"
        fill={C.cranberry}
      />
      <path
        d="M34 110 Q60 116 86 110 L86 114 Q60 119 34 114 Z"
        fill={C.cream}
      />
      <circle cx={60} cy={88} r={1.6} fill={C.cream} />
      <circle cx={60} cy={96} r={1.6} fill={C.cream} />
      <circle cx={60} cy={104} r={1.6} fill={C.cream} />
      <rect x={55} y={61} width={10} height={9} fill={C.skin} />
      {/* scarf: wrap plus a long fringed tail down the left */}
      <path
        d="M45 70 Q60 62 75 70 Q76 76 70 77 Q60 72 50 77 Q44 76 45 70 Z"
        fill={C.cream}
      />
      <path
        d="M47 72 Q60 66 73 72"
        stroke={C.cranberryDark}
        strokeWidth={1.4}
        fill="none"
      />
      <path d="M46 73 Q42 88 40 99 L48 100 Q49 88 53 76 Z" fill={C.cream} />
      <path
        d="M44 84 L50.5 85 M42.5 92 L49 93"
        stroke={C.cranberryDark}
        strokeWidth={1.6}
      />
      <path
        d="M41 99 V103 M43.5 100 V104 M46 100 V104 M48 100 V103"
        stroke={C.creamShade}
        strokeWidth={1.4}
        strokeLinecap="round"
      />
    </g>
  ),

  head: (
    <g>
      {/* small pointed ears under the buns */}
      <polygon points="40,48 31,52 41,56" fill={C.skin} />
      <polygon points="80,48 89,52 79,56" fill={C.skin} />
      {/* hair buns, the round part of her silhouette */}
      <circle cx={37} cy={40} r={7.5} fill={C.hair} />
      <circle cx={83} cy={40} r={7.5} fill={C.hair} />
      <circle cx={60} cy={47} r={20.5} fill={C.skin} />
      {/* fringe */}
      <path
        d="M40 42 Q46 34 56 37 Q62 33 70 37 Q78 35 80 42 Q74 38 66 40 Q58 37 52 41 Q46 39 40 42 Z"
        fill={C.hair}
      />
      {/* rosy cheeks */}
      <ellipse cx={46.5} cy={55} rx={4} ry={2.4} fill={C.blush} opacity={0.7} />
      <ellipse cx={73.5} cy={55} rx={4} ry={2.4} fill={C.blush} opacity={0.7} />
      {/* knitted beanie with a pom-pom */}
      <path d="M39 37 Q39 15 60 14 Q81 15 81 37 Z" fill={C.cranberry} />
      <path
        d="M50 16.5 Q47 26 47 36 M60 14 V36 M70 16.5 Q73 26 73 36"
        stroke={C.cranberryDark}
        strokeWidth={1.2}
        fill="none"
      />
      <rect x={37} y={33} width={46} height={7} rx={3.5} fill={C.cream} />
      <path
        d="M42 34.5 V38.5 M47 34.5 V38.5 M52 34.5 V38.5 M57 34.5 V38.5 M63 34.5 V38.5 M68 34.5 V38.5 M73 34.5 V38.5 M78 34.5 V38.5"
        stroke={C.creamShade}
        strokeWidth={1}
      />
      <circle cx={60} cy={12} r={6.5} fill={C.cream} />
      <circle cx={58} cy={10} r={2} fill={C.white} opacity={0.7} />
    </g>
  ),

  eyes: {
    soft: (
      <g>
        <Eye x={52} />
        <Eye x={68} />
        <Lash x={49.6} y={47.6} dir={-1} />
        <Lash x={70.4} y={47.6} dir={1} />
      </g>
    ),
    hearts: (
      <g>
        <Heart x={52} y={49} s={1.05} fill={C.ink} />
        <Heart x={68} y={49} s={1.05} fill={C.ink} />
      </g>
    ),
    welling: (
      <g>
        <Eye x={52} r={3.2} />
        <Eye x={68} r={3.2} />
        <circle cx={50.8} cy={50.4} r={0.9} fill={C.white} />
        <circle cx={66.8} cy={50.4} r={0.9} fill={C.white} />
        <path
          d="M48.5 53 Q52 54.5 55.5 53 M64.5 53 Q68 54.5 71.5 53"
          stroke={C.tear}
          strokeWidth={1.4}
          strokeLinecap="round"
          fill="none"
        />
      </g>
    ),
    wounded: (
      <g>
        <Eye x={52} y={50} r={2.3} />
        <Eye x={68} y={50} r={2.3} />
        <path
          d="M48.5 48.2 L55.5 46.3 M64.5 46.3 L71.5 48.2"
          stroke={C.eye}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      </g>
    ),
    starry: (
      <g>
        <circle cx={52} cy={49} r={3.4} fill={C.eye} />
        <circle cx={68} cy={49} r={3.4} fill={C.eye} />
        <path
          d="M53.4 45.6 L54 47.2 L55.6 47.8 L54 48.4 L53.4 50 L52.8 48.4 L51.2 47.8 L52.8 47.2 Z M69.4 45.6 L70 47.2 L71.6 47.8 L70 48.4 L69.4 50 L68.8 48.4 L67.2 47.8 L68.8 47.2 Z"
          fill={C.white}
        />
        <circle cx={50.6} cy={50.8} r={0.8} fill={C.white} />
        <circle cx={66.6} cy={50.8} r={0.8} fill={C.white} />
      </g>
    ),
    beaming: (
      <g fill="none" stroke={C.eye} strokeWidth={1.9} strokeLinecap="round">
        <path d="M48.5 50.5 Q52 45.5 55.5 50.5" />
        <path d="M64.5 50.5 Q68 45.5 71.5 50.5" />
      </g>
    ),
  },

  brows: {
    soft: (
      <g {...BROW}>
        <path d="M49 43 Q52 41.5 55 43" />
        <path d="M65 43 Q68 41.5 71 43" />
      </g>
    ),
    lifted: (
      <g {...BROW}>
        <path d="M49 41.5 Q52 39.5 55 41" />
        <path d="M65 41 Q68 39.5 71 41.5" />
      </g>
    ),
    worried: (
      <g {...BROW}>
        <path d="M49 43.5 L55 41" />
        <path d="M65 41 L71 43.5" />
      </g>
    ),
    pinched: (
      <g {...BROW} strokeWidth={2.2}>
        <path d="M48.5 44 Q52 43.5 55.5 40.5" />
        <path d="M64.5 40.5 Q68 43.5 71.5 44" />
      </g>
    ),
    high: (
      <g {...BROW}>
        <path d="M48.5 41 Q52 38 55.5 40.5" />
        <path d="M64.5 40.5 Q68 38 71.5 41" />
      </g>
    ),
    proud: (
      <g {...BROW} strokeWidth={2.2}>
        <path d="M48.5 42 Q52 40 55.5 41.5" />
        <path d="M64.5 41.5 Q68 40 71.5 42" />
      </g>
    ),
  },

  // Mouths are filled shapes, not lines, so the speaking flap (scaleY) reads.
  mouth: {
    smile: (
      <path d="M54.5 56 Q60 61 65.5 56 Q60 58.2 54.5 56 Z" fill={C.mouth} />
    ),
    sigh: <ellipse cx={60} cy={57.8} rx={2.8} ry={2.2} fill={C.mouth} />,
    wobble: (
      <path
        d="M54 59 Q57 56.4 60 58.4 Q63 56.4 66 59 Q63 60.4 60 59.6 Q57 60.4 54 59 Z"
        fill={C.mouth}
      />
    ),
    quiver: (
      <path d="M55 60.5 Q60 54.5 65 60.5 Q60 62 55 60.5 Z" fill={C.mouth} />
    ),
    gasp: (
      <g>
        <ellipse cx={60} cy={58.5} rx={3.2} ry={3.8} fill={C.mouth} />
        <ellipse cx={60} cy={60.3} rx={1.8} ry={1.4} fill={C.tongue} />
      </g>
    ),
    grin: (
      <g>
        <path
          d="M52.5 55 Q60 56.5 67.5 55 Q66.5 64 60 64 Q53.5 64 52.5 55 Z"
          fill={C.mouth}
        />
        <path
          d="M54 56 Q60 57.2 66 56 L65.6 57.8 Q60 58.8 54.4 57.8 Z"
          fill={C.white}
        />
        <ellipse cx={60} cy={62} rx={3.4} ry={1.6} fill={C.tongue} />
      </g>
    ),
  },

  arms: {
    holding: (
      <g>
        <path d="M46 76 L50 90" {...ARM} />
        <path d="M74 76 L70 90" {...ARM} />
        <Hand x={50} y={91} />
        <Hand x={70} y={91} />
      </g>
    ),
    hug: (
      <g>
        <path d="M46 76 L43 86 L64 82" {...ARM} />
        <path d="M74 76 L77 88 L57 86" {...ARM} />
        <Hand x={65} y={81} />
        <Hand x={56} y={86} />
      </g>
    ),
    "open-hold": (
      <g>
        <path d="M46 76 L40 90 L44 94" {...ARM} />
        <path d="M74 76 L80 90 L76 94" {...ARM} />
        <Hand x={44} y={95} />
        <Hand x={76} y={95} />
      </g>
    ),
    "cup-clutch": (
      <g>
        <path d="M46 76 L47 89 L54 87" {...ARM} />
        <path d="M74 76 L73 89 L66 87" {...ARM} />
        <Hand x={55} y={87} />
        <Hand x={65} y={87} />
      </g>
    ),
    "point-up": (
      <g>
        <path d="M46 76 L39 89 L39 95" {...ARM} />
        <path d="M74 76 L86 62" {...ARM} />
        <Hand x={39} y={96} />
        <Hand x={87} y={60} />
        <path
          d="M88 58 L91 50"
          stroke={C.skin}
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      </g>
    ),
    raised: (
      <g>
        <path d="M46 76 L33 60" {...ARM} />
        <path d="M74 76 L88 58 L89 48" {...ARM} />
        <Hand x={32} y={58} />
        <Hand x={89} y={46} />
      </g>
    ),
  },

  prop: {
    "album-held": <Album x={60} y={92} />,
    "album-hugged": <Album x={61} y={83} rotate={-14} />,
    "album-open": <Album x={60} y={95} open />,
    "cup-clutched": <Teacup x={60} y={84} steam={false} />,
    "cup-side": <Teacup x={39} y={91} />,
    "album-aloft": <Album x={92} y={36} rotate={16} />,
  },

  fx: {
    hearts: (
      <g className="avatar-fx-float">
        <Heart x={95} y={30} s={1.5} />
        <Heart x={104} y={18} s={1.1} />
        <Heart x={24} y={26} s={1.2} />
      </g>
    ),
    tear: (
      <path
        className="avatar-fx-drip"
        d="M48 54 Q51.5 60 48 62 Q44.5 60 48 54 Z"
        fill={C.tear}
      />
    ),
    "broken-heart": (
      <g className="avatar-fx-fade">
        <path
          d="M98 32 C91 27 93 20 98 24 L96 27 L99 29 Z"
          fill={C.cranberry}
        />
        <path
          d="M99.5 32 C106.5 27 104.5 20 99.5 24 L98 26.5 L101 29 Z"
          fill={C.cranberry}
        />
      </g>
    ),
    sparkle: (
      <g className="avatar-fx-twinkle" fill={C.gold}>
        <path d="M100 22 L102 28 L108 30 L102 32 L100 38 L98 32 L92 30 L98 28 Z" />
        <path d="M24 22 L25 25 L28 26 L25 27 L24 30 L23 27 L20 26 L23 25 Z" />
        <path d="M108 44 L109 47 L112 48 L109 49 L108 52 L107 49 L104 48 L107 47 Z" />
      </g>
    ),
    confetti: (
      <g className="avatar-fx-twinkle">
        <rect
          x={22}
          y={20}
          width={4}
          height={2.5}
          fill={C.gold}
          transform="rotate(25 24 21)"
        />
        <rect
          x={104}
          y={14}
          width={4}
          height={2.5}
          fill={C.cranberry}
          transform="rotate(-30 106 15)"
        />
        <rect
          x={16}
          y={40}
          width={4}
          height={2.5}
          fill={C.cream}
          transform="rotate(60 18 41)"
        />
        <rect
          x={106}
          y={58}
          width={4}
          height={2.5}
          fill={C.gold}
          transform="rotate(15 108 59)"
        />
        <circle cx={30} cy={10} r={1.8} fill={C.tear} />
        <circle cx={78} cy={6} r={1.8} fill={C.gold} />
        <circle cx={20} cy={58} r={1.6} fill={C.cranberry} />
        <path
          d="M110 30 L111 33 L114 34 L111 35 L110 38 L109 35 L106 34 L109 33 Z"
          fill={C.gold}
        />
      </g>
    ),
  },
} satisfies RigParts;
