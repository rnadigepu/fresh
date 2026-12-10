// Where each food sits in the open fridge on Home, and the days-left badge on top of it (owner request
// 2026-12-10). Pure: items in, sections out. The app only draws what this returns.
import { daysUntil, type Location } from './stock.ts';
import { itemIcon, type FoodIcon } from './food-icons.ts';
import type { Dimension } from './units.ts';

/** In the order they are drawn: shelves top to bottom, the crisper drawer, the door bins, then the freezer. */
export const FRIDGE_SECTIONS = ['dairy', 'eggs', 'meat', 'other', 'produce', 'drinks', 'sauces', 'freezer'] as const;
export type FridgeSection = (typeof FRIDGE_SECTIONS)[number];

export interface FridgeItem {
  id: string;
  name: string;
  category: string | null;
  icon?: string | null;
  location: Location | null;
  dimension: Dimension;
  /** Base units (pieces for counted food). */
  balance: number;
  expiryDate: string | null;
}

// Jars and bottles that live in the door: sauces, spreads, pickles and condiments.
const SAUCE_ICONS: ReadonlySet<string> = new Set<FoodIcon>([
  'ketchup',
  'mustard',
  'dijon_mustard',
  'mayonnaise',
  'pickles',
  'cornichons',
  'capers',
  'sriracha',
  'hot_sauce',
  'pesto',
  'chimichurri',
  'tahini',
  'harissa',
  'gochujang',
  'sambal_oelek',
  'tomato_chutney',
  'mango_chutney',
  'applesauce',
  'hoisin',
  'teriyaki',
  'worcestershire',
  'tamari',
  'miso',
  'ajvar',
  'tapenade',
  'doubanjiang',
]);
const isSauce = (icon: string) => SAUCE_ICONS.has(icon) || icon.endsWith('_sauce') || icon.endsWith('_paste');

/** The section one food goes in. Where a person said it is kept wins over its type. */
export function fridgeSectionOf(item: FridgeItem): FridgeSection {
  const icon = itemIcon(item);
  if (item.location === 'freezer' || item.category === 'frozen') return 'freezer';
  if (icon === 'eggs') return 'eggs';
  if (item.location === 'door_rack') return item.category === 'drinks' ? 'drinks' : 'sauces';
  if (item.location === 'meat_drawer') return 'meat';
  if (item.location === 'crisper') return 'produce';
  if (item.category === 'drinks') return 'drinks';
  if (isSauce(icon)) return 'sauces';
  if (item.category === 'dairy') return 'dairy';
  if (item.category === 'meat') return 'meat';
  if (item.category === 'produce') return 'produce';
  return 'other';
}

/** Soonest date first; food with no date after everything dated; then by name. */
function byExpiry<T extends FridgeItem>(today: string) {
  return (a: T, b: T) => {
    const da = daysUntil(a.expiryDate, today);
    const db = daysUntil(b.expiryDate, today);
    if (da !== db) return da === null ? 1 : db === null ? -1 : da - db;
    return a.name.localeCompare(b.name);
  };
}

/** Food in stock, grouped by section in drawing order, soonest to expire first. Empty sections are left out. */
export function fridgeLayout<T extends FridgeItem>(items: readonly T[], today: string): { section: FridgeSection; items: T[] }[] {
  const groups = new Map<FridgeSection, T[]>();
  for (const item of items) {
    if (item.balance <= 0) continue;
    const s = fridgeSectionOf(item);
    groups.set(s, [...(groups.get(s) ?? []), item]);
  }
  return FRIDGE_SECTIONS.filter((s) => groups.has(s)).map((section) => ({
    section,
    items: groups.get(section)!.sort(byExpiry<T>(today)),
  }));
}

export type BadgeTone = 'expired' | 'soon' | 'ok';

/** The badge on top of a food: "Expired", "Today", "2d", "3w". Null when no date is known. */
export function fridgeBadge(
  expiryDate: string | null,
  today: string,
  soonDays: number,
): { text: string; tone: BadgeTone } | null {
  const d = daysUntil(expiryDate, today);
  if (d === null) return null;
  if (d < 0) return { text: 'Expired', tone: 'expired' };
  const text = d === 0 ? 'Today' : d < 14 ? `${d}d` : `${Math.floor(d / 7)}w`;
  return { text, tone: d <= soonDays ? 'soon' : 'ok' };
}

/** How many eggs are left, counting only eggs stored by the piece. Null when none are counted that way. */
export function eggCount(items: readonly FridgeItem[]): number | null {
  const counted = items.filter((i) => i.balance > 0 && i.dimension === 'count' && fridgeSectionOf(i) === 'eggs');
  if (!counted.length) return null;
  return Math.round(counted.reduce((n, i) => n + i.balance, 0));
}

/**
 * How big each food is drawn in the open fridge, so a full fridge still fits in a short scroll (owner request
 * 2026-12-10): the more food, the smaller the pictures, and names are dropped once they would be too small to read.
 */
export function fridgeTileSize(itemCount: number): { tile: number; names: boolean } {
  if (itemCount <= 8) return { tile: 52, names: true };
  if (itemCount <= 18) return { tile: 44, names: true };
  if (itemCount <= 32) return { tile: 38, names: false };
  return { tile: 32, names: false };
}

/**
 * A full fridge shows closed categories, each with a count, instead of every food (owner request 2026-12-10).
 * True when there is more food than the limit.
 */
export function fridgeShowsCategories(itemCount: number, above: number): boolean {
  return itemCount > above;
}

/**
 * The categories that start open when the fridge shows categories: those holding food that goes off within
 * `withinDays` days, or has already expired. Food with no date never opens one.
 */
export function fridgeCategoriesOpenAtStart<T extends FridgeItem>(
  layout: readonly { section: FridgeSection; items: readonly T[] }[],
  today: string,
  withinDays: number,
): Set<FridgeSection> {
  const open = new Set<FridgeSection>();
  for (const { section, items } of layout) {
    const soon = items.some((i) => {
      const d = daysUntil(i.expiryDate, today);
      return d !== null && d <= withinDays;
    });
    if (soon) open.add(section);
  }
  return open;
}
