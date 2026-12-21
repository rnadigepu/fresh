// Magnets people make for the Home fridge door (owner request 2026-12-20, decision 0027): a retro magnet, a few
// words on a coloured magnet, or a round photo. They sit with the fridge-photo magnets, the note and the widgets,
// move the same way, and go when dropped on the X. This file holds the rules: which stickers and colours exist,
// how words are tidied, and how the saved list is read back.
import { FOOD_ICONS, type FoodIcon } from './food-icons.ts';

/**
 * Food stickers people could add before 2026-12-21. The sheet no longer offers them (owner request 2026-12-21), but
 * ones already on a fridge still show until someone takes them off.
 */
export const MAGNET_STICKERS = [
  'apple',
  'strawberry',
  'cherry',
  'watermelon',
  'banana',
  'pineapple',
  'peach',
  'lemon',
  'orange',
  'kiwi',
  'avocado',
  'carrot',
  'broccoli',
  'tomato',
  'corn',
  'mushroom',
  'pizza',
  'hamburger',
  'sushi',
  'ramen',
  'pancakes',
  'coffee',
  'smoothie',
  'honey',
] as const satisfies readonly FoodIcon[];

/**
 * Retro magnets offered on the "Add a magnet" sheet, in this order (owner request 2026-12-21): the trendy
 * groovy set, each cut to its own shape. The app draws them.
 */
export const MAGNET_CHARMS = [
  'smiley',
  'rainbow',
  'daisy',
  'heart',
  'star',
  'bolt',
  'mushroom',
  'cherries',
  'sun',
  'cloud',
  'peace',
  'hello',
] as const;
export type MagnetCharm = (typeof MAGNET_CHARMS)[number];

/** Colours a word magnet can be. The app's theme turns each into a colour; dark text reads on every one. */
export const MAGNET_COLOURS = ['yellow', 'red', 'orange', 'green', 'blue', 'purple', 'pink', 'white'] as const;
export type MagnetColour = (typeof MAGNET_COLOURS)[number];

export type CustomMagnet =
  | { id: string; kind: 'sticker'; sticker: FoodIcon; x: number; y: number }
  | { id: string; kind: 'charm'; charm: MagnetCharm; x: number; y: number }
  | { id: string; kind: 'word'; text: string; colour: MagnetColour; x: number; y: number }
  | { id: string; kind: 'photo'; path: string; x: number; y: number };

const ICONS: ReadonlySet<string> = new Set(FOOD_ICONS);
const CHARMS: ReadonlySet<string> = new Set(MAGNET_CHARMS);
const COLOURS: ReadonlySet<string> = new Set(MAGNET_COLOURS);
const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const ID = new RegExp(`^${UUID}$`, 'i');
/** A photo magnet's file: <household id>/<magnet id>.jpg in the household's private folder. */
const PHOTO = new RegExp(`^(${UUID})/(${UUID})\\.jpg$`, 'i');

const fraction = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1 ? Math.round(v * 10000) / 10000 : null;

/** Words for a word magnet: spaces tidied, cut to `max` characters (emoji count as one). Null when nothing is left. */
export function tidyWord(text: string, max: number): string | null {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return null;
  return [...clean].slice(0, max).join('').trim() || null;
}

/** The path a new photo magnet is saved at. */
export function photoMagnetPath(householdId: string, magnetId: string): string {
  return `${householdId}/${magnetId}.jpg`;
}

/**
 * The saved list, checked. Anything malformed is dropped rather than drawn: an unknown sticker, empty words, a
 * photo outside this household's folder, a place off the fridge, a repeated id. At most `max` are kept.
 */
export function readCustomMagnets(
  raw: unknown,
  opts: { householdId: string; max: number; maxWordLength: number },
): CustomMagnet[] {
  if (!Array.isArray(raw)) return [];
  const out: CustomMagnet[] = [];
  const seen = new Set<string>();
  for (const v of raw) {
    if (out.length >= opts.max) break;
    if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
    const o = v as Record<string, unknown>;
    const id = typeof o.id === 'string' && ID.test(o.id) ? o.id.toLowerCase() : null;
    const x = fraction(o.x);
    const y = fraction(o.y);
    if (!id || seen.has(id) || x === null || y === null) continue;
    if (o.kind === 'sticker' && typeof o.sticker === 'string' && ICONS.has(o.sticker)) {
      out.push({ id, kind: 'sticker', sticker: o.sticker as FoodIcon, x, y });
    } else if (o.kind === 'charm' && typeof o.charm === 'string' && CHARMS.has(o.charm)) {
      out.push({ id, kind: 'charm', charm: o.charm as MagnetCharm, x, y });
    } else if (o.kind === 'word' && typeof o.text === 'string') {
      const text = tidyWord(o.text, opts.maxWordLength);
      if (!text) continue;
      const colour = typeof o.colour === 'string' && COLOURS.has(o.colour) ? (o.colour as MagnetColour) : 'yellow';
      out.push({ id, kind: 'word', text, colour, x, y });
    } else if (o.kind === 'photo' && typeof o.path === 'string') {
      const m = PHOTO.exec(o.path);
      if (!m || m[1]!.toLowerCase() !== opts.householdId.toLowerCase()) continue;
      out.push({ id, kind: 'photo', path: o.path, x, y });
    } else {
      continue;
    }
    seen.add(id);
  }
  return out;
}
