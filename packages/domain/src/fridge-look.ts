// The look of a household's real fridge, read by AI from one photo (owner request 2026-12-10, decision 0020): its
// colour, handle colour, door style and where the magnets are. The AI answer is never trusted as-is: this file
// checks and tidies it before the app cuts magnets out of the photo or draws the door.

// Four-door fridges (two freezer doors above or below two fridge doors) added on 2026-12-16, when people started
// choosing their fridge type during sign-up (owner request, decision 0022).
export const DOOR_STYLES = [
  'single',
  'french',
  'side_by_side',
  'top_freezer',
  'bottom_freezer',
  'four_top_freezer',
  'four_bottom_freezer',
] as const;
export type DoorStyle = (typeof DOOR_STYLES)[number];

/** One door of the fridge, as fractions of the whole front. It swings open on its hinge side. */
export interface DoorPanel {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'fridge' | 'freezer';
  hinge: 'left' | 'right';
}

/** Where the freezer line sits on fridges with a freezer above or below. */
const TOP_FREEZER = 0.3;
const BOTTOM_FREEZER = 0.68;

/**
 * The doors of each fridge type, top to bottom then left to right. Doors in the left half hinge on the left and
 * doors in the right half on the right, so a pair opens from the middle.
 */
export function doorPanels(style: DoorStyle): DoorPanel[] {
  const pair = (y: number, h: number, kind: DoorPanel['kind']): DoorPanel[] => [
    { x: 0, y, w: 0.5, h, kind, hinge: 'left' },
    { x: 0.5, y, w: 0.5, h, kind, hinge: 'right' },
  ];
  const whole = (y: number, h: number, kind: DoorPanel['kind']): DoorPanel => ({ x: 0, y, w: 1, h, kind, hinge: 'left' });
  switch (style) {
    case 'french':
      return pair(0, 1, 'fridge');
    case 'side_by_side':
      return [
        { x: 0, y: 0, w: 0.5, h: 1, kind: 'freezer', hinge: 'left' },
        { x: 0.5, y: 0, w: 0.5, h: 1, kind: 'fridge', hinge: 'right' },
      ];
    case 'top_freezer':
      return [whole(0, TOP_FREEZER, 'freezer'), whole(TOP_FREEZER, 1 - TOP_FREEZER, 'fridge')];
    case 'bottom_freezer':
      return [whole(0, BOTTOM_FREEZER, 'fridge'), whole(BOTTOM_FREEZER, 1 - BOTTOM_FREEZER, 'freezer')];
    case 'four_top_freezer':
      return [...pair(0, TOP_FREEZER, 'freezer'), ...pair(TOP_FREEZER, 1 - TOP_FREEZER, 'fridge')];
    case 'four_bottom_freezer':
      return [...pair(0, BOTTOM_FREEZER, 'fridge'), ...pair(BOTTOM_FREEZER, 1 - BOTTOM_FREEZER, 'freezer')];
    default:
      return [whole(0, 1, 'fridge')];
  }
}

/** The door a point (fractions of the front) falls on; a magnet goes on the door under its centre. */
export function panelAt(panels: readonly DoorPanel[], x: number, y: number): number {
  const i = panels.findIndex((p) => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h);
  return i >= 0 ? i : panels.length - 1;
}

/**
 * The door the "Welcome back" greeting is written on: the first fridge (not freezer) door on the left, else the first
 * fridge door (side by side has its fridge on the right).
 */
export function greetingPanel(panels: readonly DoorPanel[]): number {
  const left = panels.findIndex((p) => p.kind === 'fridge' && p.x === 0);
  if (left >= 0) return left;
  const any = panels.findIndex((p) => p.kind === 'fridge');
  return any >= 0 ? any : 0;
}

/** A rectangle as fractions (0 to 1) of the photo or of the door: left, top, width, height. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** One magnet: where to cut it out of the photo, and where it sits on the door. */
export interface MagnetSpot {
  crop: Box;
  place: Box;
}

export interface FridgeLook {
  /** "#RRGGBB", or null when the colour could not be read (the app then uses its own door colour). */
  bodyColour: string | null;
  handleColour: string | null;
  doorStyle: DoorStyle;
  /** The door's width divided by its height in the photo, so magnets keep their places. */
  doorAspect: number;
  magnets: MagnetSpot[];
}

export type FridgeLookResult = { ok: true; look: FridgeLook } | { ok: false; reason: 'not_a_fridge' | 'unreadable' };

/** "#abc", "ABCDEF", "#aabbcc" become "#AABBCC". Anything else is null. */
export function normaliseHex(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const v = value.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(v)) return `#${[...v].map((c) => c + c).join('')}`.toUpperCase();
  if (/^[0-9a-f]{6}$/i.test(v)) return `#${v}`.toUpperCase();
  return null;
}

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** A box inside the photo, or null when the numbers are missing or it has no area. */
function readBox(raw: unknown): Box | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const [x, y, w, h] = [num(r.x), num(r.y), num(r.w), num(r.h)];
  if (x === null || y === null || w === null || h === null) return null;
  const left = clamp01(x);
  const top = clamp01(y);
  const right = clamp01(x + w);
  const bottom = clamp01(y + h);
  if (right - left <= 0 || bottom - top <= 0) return null;
  return { x: left, y: top, w: right - left, h: bottom - top };
}

const round = (v: number) => Math.round(v * 1000) / 1000;

/**
 * Checks the AI's answer. Magnets must sit on the door, be neither specks nor most of the door, and are kept
 * top to bottom up to `maxMagnets`. A missing door box means the whole photo is the door. `photoAspect` is the
 * photo's width divided by its height.
 */
export function normaliseFridgeLook(
  raw: unknown,
  { maxMagnets, photoAspect }: { maxMagnets: number; photoAspect: number },
): FridgeLookResult {
  if (!raw || typeof raw !== 'object') return { ok: false, reason: 'unreadable' };
  const r = raw as Record<string, unknown>;
  if (r.isFridge === false) return { ok: false, reason: 'not_a_fridge' };

  const door = readBox(r.door) ?? { x: 0, y: 0, w: 1, h: 1 };
  const doorStyle = DOOR_STYLES.includes(r.doorStyle as DoorStyle) ? (r.doorStyle as DoorStyle) : 'single';
  const list = Array.isArray(r.magnets) ? r.magnets : [];

  const magnets: MagnetSpot[] = [];
  for (const m of list) {
    const crop = readBox(m);
    if (!crop) continue;
    const cx = crop.x + crop.w / 2;
    const cy = crop.y + crop.h / 2;
    if (cx < door.x || cx > door.x + door.w || cy < door.y || cy > door.y + door.h) continue;
    const place = {
      x: round((crop.x - door.x) / door.w),
      y: round((crop.y - door.y) / door.h),
      w: round(crop.w / door.w),
      h: round(crop.h / door.h),
    };
    if (place.w < 0.02 || place.h < 0.01 || place.w > 0.5 || place.h > 0.35) continue;
    magnets.push({ crop: { x: round(crop.x), y: round(crop.y), w: round(crop.w), h: round(crop.h) }, place });
  }
  magnets.sort((a, b) => a.place.y - b.place.y || a.place.x - b.place.x);

  return {
    ok: true,
    look: {
      bodyColour: normaliseHex(r.bodyColour),
      handleColour: normaliseHex(r.handleColour),
      doorStyle,
      doorAspect: round(Math.min(1.5, Math.max(0.2, (door.w / door.h) * photoAspect))),
      magnets: magnets.slice(0, Math.max(0, maxMagnets)),
    },
  };
}

/** Relative luminance (WCAG 2) of "#RRGGBB". */
function luminance(hex: string): number {
  const ch = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = ch.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

/** Whether light or dark text reads better on this door colour (higher WCAG contrast wins). */
export function textOn(hex: string): 'light' | 'dark' {
  const l = luminance(hex);
  const onWhite = 1.05 / (l + 0.05);
  const onBlack = (l + 0.05) / 0.05;
  return onWhite >= onBlack ? 'light' : 'dark';
}
