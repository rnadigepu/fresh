// The retro magnets people can put on the Home fridge door (owner request 2026-12-21): the trendy groovy set, each
// cut to its own shape, drawn in the fridge's cartoon style with the same dark outline as the doors. Which ones
// exist is MAGNET_CHARMS in @fresh/domain. Shapes built from circles are outlined as one: every outline is drawn
// first and every fill on top, so the overlaps never show a line.
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Text as SvgText } from 'react-native-svg';
import type { MagnetCharm } from '@fresh/domain';
import { fonts, fridgeArt, magnetColours } from '@fresh/ui';

const INK = fridgeArt.outline;
const LINE = 5;
const { yellow, red, orange, green, blue, purple, pink, white } = magnetColours;

/** Screen-reader names. */
export const CHARM_NAMES: Record<MagnetCharm, string> = {
  smiley: 'Smiley face',
  rainbow: 'Rainbow',
  daisy: 'Daisy',
  heart: 'Heart',
  star: 'Star',
  bolt: 'Lightning bolt',
  mushroom: 'Mushroom',
  cherries: 'Cherries',
  sun: 'Sun',
  cloud: 'Cloud',
  peace: 'Peace sign',
  hello: 'Hello bubble',
};

export function RetroMagnet({ charm, size }: { charm: MagnetCharm; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {SHAPES[charm]()}
    </Svg>
  );
}

type Dot = [cx: number, cy: number, r: number];

/** Circles outlined as one shape. */
function Blob({ dots, fill }: { dots: Dot[]; fill: string }) {
  return (
    <G>
      {dots.map(([cx, cy, r], i) => (
        <Circle key={`o${i}`} cx={cx} cy={cy} r={r} fill={INK} stroke={INK} strokeWidth={LINE * 2} />
      ))}
      {dots.map(([cx, cy, r], i) => (
        <Circle key={`f${i}`} cx={cx} cy={cy} r={r} fill={fill} />
      ))}
    </G>
  );
}

const cloudDots = (cx: number, cy: number, k: number): Dot[] => [
  [cx - 12 * k, cy + 3 * k, 9 * k],
  [cx, cy - 4 * k, 12 * k],
  [cx + 12 * k, cy + 3 * k, 9 * k],
  [cx - 4 * k, cy + 6 * k, 9 * k],
  [cx + 5 * k, cy + 6 * k, 9 * k],
];

/** A soft highlight, like light on a glossy magnet. */
const Shine = ({
  cx,
  cy,
  rx = 7,
  ry = 4,
  turn = -35,
}: {
  cx: number;
  cy: number;
  rx?: number;
  ry?: number;
  turn?: number;
}) => <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={white} opacity={0.75} transform={`rotate(${turn} ${cx} ${cy})`} />;

const arc = (r: number) => `M ${50 - r} 66 A ${r} ${r} 0 0 1 ${50 + r} 66`;

function starPoints(cx: number, cy: number, outer: number, inner: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

const SHAPES: Record<MagnetCharm, () => React.ReactNode> = {
  smiley: () => (
    <G>
      <Circle cx={50} cy={50} r={43} fill={yellow} stroke={INK} strokeWidth={LINE} />
      <Ellipse cx={37} cy={40} rx={5} ry={8} fill={INK} />
      <Ellipse cx={63} cy={40} rx={5} ry={8} fill={INK} />
      <Path d="M 29 57 Q 50 80 71 57" fill="none" stroke={INK} strokeWidth={LINE} strokeLinecap="round" />
      <Shine cx={28} cy={26} />
    </G>
  ),
  rainbow: () => (
    <G>
      <Path d={arc(26)} fill="none" stroke={INK} strokeWidth={44} />
      <Path d={arc(39.5)} fill="none" stroke={red} strokeWidth={9} />
      <Path d={arc(30.5)} fill="none" stroke={orange} strokeWidth={9} />
      <Path d={arc(21.5)} fill="none" stroke={yellow} strokeWidth={9} />
      <Path d={arc(12.5)} fill="none" stroke={blue} strokeWidth={9} />
      {[35, 26, 17].map((r) => (
        <Path key={r} d={arc(r)} fill="none" stroke={INK} strokeWidth={1.5} />
      ))}
      <Blob dots={cloudDots(20, 70, 0.75)} fill={white} />
      <Blob dots={cloudDots(80, 70, 0.75)} fill={white} />
    </G>
  ),
  daisy: () => {
    const petals = Array.from({ length: 8 }, (_, i) => i * 45);
    const petal = (deg: number, fill: string, stroke?: string) => (
      <Ellipse
        key={`${fill}${deg}`}
        cx={50}
        cy={25}
        rx={11}
        ry={19}
        fill={fill}
        stroke={stroke}
        strokeWidth={stroke ? LINE * 2 : 0}
        transform={`rotate(${deg} 50 50)`}
      />
    );
    return (
      <G>
        {petals.map((d) => petal(d, INK, INK))}
        {petals.map((d) => petal(d, white))}
        <Circle cx={50} cy={50} r={15} fill={yellow} stroke={INK} strokeWidth={LINE} />
        <Shine cx={45} cy={44} rx={4} ry={2.5} />
      </G>
    );
  },
  heart: () => (
    <G>
      <Path
        d="M 50 88 C 22 68 7 50 12 32 C 17 14 40 10 50 28 C 60 10 83 14 88 32 C 93 50 78 68 50 88 Z"
        fill={red}
        stroke={INK}
        strokeWidth={LINE}
        strokeLinejoin="round"
      />
      <Shine cx={28} cy={30} />
    </G>
  ),
  star: () => (
    <G>
      <Polygon
        points={starPoints(50, 54, 46, 21)}
        fill={yellow}
        stroke={INK}
        strokeWidth={LINE}
        strokeLinejoin="round"
      />
      <Shine cx={42} cy={36} rx={5} ry={3} />
    </G>
  ),
  bolt: () => (
    <G>
      <Polygon
        points="58,4 16,56 44,56 34,96 84,40 56,40 68,4"
        fill={orange}
        stroke={INK}
        strokeWidth={LINE}
        strokeLinejoin="round"
      />
      <Shine cx={50} cy={24} rx={6} ry={3} turn={-55} />
    </G>
  ),
  mushroom: () => (
    <G>
      <Path
        d="M 35 52 L 32 86 Q 50 95 68 86 L 65 52 Z"
        fill={white}
        stroke={INK}
        strokeWidth={LINE}
        strokeLinejoin="round"
      />
      <Path
        d="M 6 56 C 6 22 30 7 50 7 C 70 7 94 22 94 56 Z"
        fill={red}
        stroke={INK}
        strokeWidth={LINE}
        strokeLinejoin="round"
      />
      {(
        [
          [28, 34, 7],
          [54, 22, 6],
          [74, 38, 7],
          [48, 44, 5],
        ] as Dot[]
      ).map(([cx, cy, r]) => (
        <Circle key={`${cx}`} cx={cx} cy={cy} r={r} fill={white} stroke={INK} strokeWidth={2.5} />
      ))}
    </G>
  ),
  cherries: () => (
    <G>
      {['M 32 66 Q 38 34 62 14', 'M 68 68 Q 62 40 62 14'].map((d) => (
        <G key={d}>
          <Path d={d} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
          <Path d={d} fill="none" stroke={green} strokeWidth={3.5} strokeLinecap="round" />
        </G>
      ))}
      <Path
        d="M 62 14 Q 80 4 90 20 Q 74 28 62 14 Z"
        fill={green}
        stroke={INK}
        strokeWidth={LINE}
        strokeLinejoin="round"
      />
      <Circle cx={31} cy={72} r={18} fill={red} stroke={INK} strokeWidth={LINE} />
      <Circle cx={69} cy={74} r={18} fill={red} stroke={INK} strokeWidth={LINE} />
      <Shine cx={24} cy={66} rx={5} ry={3} />
      <Shine cx={62} cy={68} rx={5} ry={3} />
    </G>
  ),
  sun: () => {
    const rays = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);
    const ray = (a: number, colour: string, width: number) => (
      <Line
        key={`${colour}${a}`}
        x1={50 + 33 * Math.cos(a)}
        y1={50 + 33 * Math.sin(a)}
        x2={50 + 44 * Math.cos(a)}
        y2={50 + 44 * Math.sin(a)}
        stroke={colour}
        strokeWidth={width}
        strokeLinecap="round"
      />
    );
    return (
      <G>
        {rays.map((a) => ray(a, INK, 12))}
        {rays.map((a) => ray(a, orange, 5))}
        <Circle cx={50} cy={50} r={29} fill={yellow} stroke={INK} strokeWidth={LINE} />
        <Circle cx={38} cy={56} r={4} fill={pink} />
        <Circle cx={62} cy={56} r={4} fill={pink} />
        <Path
          d="M 41 46 Q 44 42 47 46 M 53 46 Q 56 42 59 46"
          fill="none"
          stroke={INK}
          strokeWidth={3}
          strokeLinecap="round"
        />
        <Path d="M 43 56 Q 50 63 57 56" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      </G>
    );
  },
  cloud: () => (
    <G>
      {[30, 50, 70].map((x, i) => (
        <Path
          key={x}
          d={`M ${x} ${74 + (i % 2) * 6} q -5 8 0 12 q 5 -4 0 -12 Z`}
          fill={blue}
          stroke={INK}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      ))}
      <Blob dots={cloudDots(50, 46, 1.6)} fill={white} />
      <Shine cx={36} cy={34} rx={6} ry={3} />
    </G>
  ),
  peace: () => (
    <G>
      <Circle cx={50} cy={50} r={43} fill={purple} stroke={INK} strokeWidth={LINE} />
      <Circle cx={50} cy={50} r={27} fill="none" stroke={INK} strokeWidth={7} />
      <Line x1={50} y1={23} x2={50} y2={77} stroke={INK} strokeWidth={7} strokeLinecap="round" />
      <Line x1={50} y1={50} x2={31} y2={69} stroke={INK} strokeWidth={7} strokeLinecap="round" />
      <Line x1={50} y1={50} x2={69} y2={69} stroke={INK} strokeWidth={7} strokeLinecap="round" />
      <Shine cx={26} cy={28} />
    </G>
  ),
  hello: () => (
    <G>
      <Path
        d="M 18 18 H 82 Q 94 18 94 30 V 58 Q 94 70 82 70 H 44 L 20 88 L 27 70 H 18 Q 6 70 6 58 V 30 Q 6 18 18 18 Z"
        fill={pink}
        stroke={INK}
        strokeWidth={LINE}
        strokeLinejoin="round"
      />
      <SvgText x={50} y={52} fontFamily={fonts.heading} fontSize={23} fill={INK} textAnchor="middle">
        hello
      </SvgText>
    </G>
  ),
};
