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

/**
 * Where a magnet or the sticky note lands when it is dragged and let go (owner request 2026-12-16, decision 0024):
 * wholly on the door under its centre, since each door swings on its own and would cut a magnet across a seam in
 * half. Off the edge of the fridge counts as the nearest door. Its size never changes. Anything landing on
 * `keepClear` (the "Open fridge" button) moves up until it is just above it, so the way in always shows.
 */
export function dropOnDoor(panels: readonly DoorPanel[], box: Box, keepClear?: Box): Box {
  const cx = Math.min(0.999, Math.max(0, box.x + box.w / 2));
  const cy = Math.min(0.999, Math.max(0, box.y + box.h / 2));
  const p = panels[panelAt(panels, cx, cy)];
  if (!p) return box;
  const fit = (start: number, size: number, from: number, span: number) =>
    size >= span ? from : Math.min(from + span - size, Math.max(from, start));
  const x = fit(box.x, box.w, p.x, p.w);
  let y = fit(box.y, box.h, p.y, p.h);
  const k = keepClear;
  if (k && overlaps({ x, y, w: box.w, h: box.h }, k)) y = Math.max(p.y, k.y - box.h);
  return { x: round(x), y: round(y), w: box.w, h: box.h };
}

/**
 * Where the sticky note starts before anyone moves it: on a fridge door other than the greeting's when there is one
 * (else any other door, else the greeting's own door, low down), on the side away from the brand, wholly on that door.
 */
export function noteHome(
  panels: readonly DoorPanel[],
  note: { w: number; h: number },
  keepClear?: Box,
): { x: number; y: number } {
  const hello = greetingPanel(panels);
  const all = panels.map((p, i) => ({ p, i }));
  const order = [
    ...all.filter(({ p, i }) => i !== hello && p.kind === 'fridge'),
    ...all.filter(({ p, i }) => i !== hello && p.kind !== 'fridge'),
    ...all.filter(({ i }) => i === hello),
  ];
  let spot: Box | null = null;
  for (const { p, i } of order) {
    const along = i === hello ? 0.62 : 0.55;
    const x = p.x + p.w - note.w - Math.min(0.04, Math.max(0, p.w - note.w) / 2);
    const y = p.y + Math.max(0.02, Math.min(p.h * along, p.h - note.h - 0.02));
    spot = dropOnDoor(panels, { x, y, ...note }, keepClear);
    // A door too short to hold the note clear of the button is skipped for the next one.
    if (!keepClear || !overlaps(spot, keepClear)) break;
  }
  return spot ? { x: spot.x, y: spot.y } : { x: 0, y: 0 };
}

/**
 * Whether a dragged magnet was let go over a target such as the bin (owner request 2026-12-18): its centre must be
 * over it, so brushing past with a corner never removes anything.
 */
export function droppedOn(box: Box, target: Box): boolean {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  return cx >= target.x && cx <= target.x + target.w && cy >= target.y && cy <= target.y + target.h;
}

/** Whether two boxes cover any of the same space (touching edges do not count). */
function overlaps(a: Box, b: Box): boolean {
  const e = 1e-6;
  return a.x < b.x + b.w - e && a.x + a.w > b.x + e && a.y < b.y + b.h - e && a.y + a.h > b.y + e;
}

/** The sticky note's words as saved: trimmed, no long runs of blank lines, at most `maxLength` characters. */
export function tidyNote(text: unknown, maxLength: number): string | null {
  if (typeof text !== 'string') return null;
  const tidy = text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const chars = [...tidy].slice(0, Math.max(0, maxLength)).join('').trim();
  return chars ? chars : null;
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
