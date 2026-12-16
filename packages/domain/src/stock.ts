// Fridge and stock rules used by the Fridge, Update stock and Add item screens. Pure: no clock, no I/O.
// Dates are plain local calendar dates ('YYYY-MM-DD'); the app passes today's LOCAL date in.
import { fromBase, roundForDisplay, toBase, type Dimension, type Unit } from './units.ts';
import { isLow } from './ledger.ts';
import type { ExpiryStatus } from './expiry.ts';

// ---------------------------------------------------------------------------
// Expiry by local calendar date
// ---------------------------------------------------------------------------
const DAY = 24 * 60 * 60 * 1000;

function parseDate(d: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  if (!m) return null;
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(t) ? null : t;
}

/** Whole days from today to the expiry date. Negative means expired. Both are local dates, 'YYYY-MM-DD'. */
export function daysUntil(expiryDate: string | null | undefined, today: string): number | null {
  if (!expiryDate) return null;
  const e = parseDate(expiryDate);
  const t = parseDate(today);
  if (e === null || t === null) return null;
  return Math.round((e - t) / DAY);
}

export function expiryStatusOn(expiryDate: string | null | undefined, today: string, soonDays = 3): ExpiryStatus {
  const d = daysUntil(expiryDate, today);
  if (d === null) return 'none';
  if (d < 0) return 'expired';
  if (d === 0) return 'today';
  return d <= soonDays ? 'soon' : 'ok';
}

export type ExpiryBadge =
  { kind: 'expired' } | { kind: 'today' } | { kind: 'days'; n: number } | { kind: 'weeks'; n: number };

export function expiryBadge(days: number | null): ExpiryBadge | null {
  if (days === null) return null;
  if (days < 0) return { kind: 'expired' };
  if (days === 0) return { kind: 'today' };
  if (days < 14) return { kind: 'days', n: days };
  return { kind: 'weeks', n: Math.floor(days / 7) };
}

// ---------------------------------------------------------------------------
// Units, stepper, typed amounts
// ---------------------------------------------------------------------------
const UNITS: Record<Dimension, Unit[]> = { mass: ['g', 'kg'], volume: ['ml', 'l'], count: ['each'] };

export function unitsFor(dimension: Dimension): Unit[] {
  return [...UNITS[dimension]];
}

const STEP: Record<Unit, number> = {
  g: 50,
  kg: 0.1,
  oz: 1,
  lb: 0.25,
  ml: 50,
  l: 0.1,
  tsp: 1,
  tbsp: 1,
  cup: 0.25,
  each: 1,
};

export function stepFor(unit: Unit): number {
  return STEP[unit];
}

/** One stepper press: snaps to the step grid, never below zero, no floating point dust. */
export function stepQuantity(value: number, unit: Unit, direction: 1 | -1): number {
  const step = STEP[unit];
  const n = value / step;
  const next = direction === 1 ? Math.floor(n + 1e-9) + 1 : Math.ceil(n - 1e-9) - 1;
  return Math.max(0, Math.round(next * step * 1e6) / 1e6);
}

/** Parses a typed amount. Accepts a decimal comma. Returns null for empty, negative or non-numeric input. */
export function parseQuantity(text: string): number | null {
  const t = text.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$|^\.\d+$/.test(t)) return null;
  const v = Number(t);
  return Number.isFinite(v) && v >= 0 ? v : null;
}

/** Shows a base quantity in the item's unit, or else the most readable one (1500 ml -> 1.5 l). */
export function bestDisplay(
  baseQuantity: number,
  dimension: Dimension,
  preferred?: Unit,
): { value: number; unit: Unit } {
  if (preferred && UNITS[dimension].includes(preferred)) {
    return { value: roundForDisplay(fromBase(baseQuantity, preferred), 2), unit: preferred };
  }
  if (dimension === 'count') return { value: roundForDisplay(baseQuantity, 2), unit: 'each' };
  const big: Unit = dimension === 'mass' ? 'kg' : 'l';
  const small: Unit = dimension === 'mass' ? 'g' : 'ml';
  const unit = baseQuantity >= 1000 ? big : small;
  return { value: roundForDisplay(fromBase(baseQuantity, unit), 2), unit };
}

// ---------------------------------------------------------------------------
// "How much is left?" -> one ledger change
// ---------------------------------------------------------------------------
export type ManualReason = 'bought' | 'used_up' | 'thrown_away' | 'correction';
export type StockChangeProblem =
  'not_a_number' | 'negative' | 'no_change' | 'bought_must_increase' | 'use_must_decrease';

/**
 * The person states what is LEFT; the ledger stores the difference. The reason must match the direction
 * so savings (used up) and waste (thrown away) figures stay honest; a correction may go either way.
 */
export function planStockChange(args: {
  currentBase: number;
  target: number;
  unit: Unit;
  reason: ManualReason;
}): { ok: true; delta: number } | { ok: false; problem: StockChangeProblem } {
  if (!Number.isFinite(args.target)) return { ok: false, problem: 'not_a_number' };
  if (args.target < 0) return { ok: false, problem: 'negative' };
  const delta = Math.round((toBase(args.target, args.unit) - args.currentBase) * 1e6) / 1e6;
  if (Math.abs(delta) < 1e-9) return { ok: false, problem: 'no_change' };
  if (args.reason === 'bought' && delta < 0) return { ok: false, problem: 'bought_must_increase' };
  if ((args.reason === 'used_up' || args.reason === 'thrown_away') && delta > 0) {
    return { ok: false, problem: 'use_must_decrease' };
  }
  return { ok: true, delta };
}

export function suggestReason(currentBase: number, targetBase: number): ManualReason {
  return targetBase > currentBase ? 'bought' : 'used_up';
}

// ---------------------------------------------------------------------------
// Fridge list
// ---------------------------------------------------------------------------
export interface StockItem {
  id: string;
  name: string;
  dimension: Dimension;
  lowThreshold: number;
  /** Current stock in base units. */
  balance: number;
  expiryDate: string | null;
}

export type InventoryFilter = 'all' | 'expiring' | 'low';

const lowOf = (i: StockItem) => isLow({ id: i.id, dimension: i.dimension, lowThreshold: i.lowThreshold }, i.balance);
const expiringOf = (i: StockItem, today: string, soonDays: number) =>
  ['expired', 'today', 'soon'].includes(expiryStatusOn(i.expiryDate, today, soonDays));

export function inventoryCounts(items: readonly StockItem[], today: string, soonDays = 3) {
  return {
    all: items.length,
    low: items.filter(lowOf).length,
    expiring: items.filter((i) => expiringOf(i, today, soonDays)).length,
  };
}

/** Low items first (by name), then everything else by days to expiry (no date last), then by name. */
export function filterInventory(
  items: readonly StockItem[],
  filter: InventoryFilter,
  today: string,
  soonDays = 3,
): StockItem[] {
  const shown = items.filter((i) =>
    filter === 'low' ? lowOf(i) : filter === 'expiring' ? expiringOf(i, today, soonDays) : true,
  );
  const days = (i: StockItem) => daysUntil(i.expiryDate, today) ?? Number.POSITIVE_INFINITY;
  return [...shown].sort((a, b) => {
    if (filter !== 'expiring') {
      const la = lowOf(a) ? 0 : 1;
      const lb = lowOf(b) ? 0 : 1;
      if (la !== lb) return la - lb;
      if (la === 0) return a.name.localeCompare(b.name);
    }
    return days(a) - days(b) || a.name.localeCompare(b.name);
  });
}

// ---------------------------------------------------------------------------
// Renaming an item
// ---------------------------------------------------------------------------
export const MAX_ITEM_NAME = 80;

/** A tidy item name (spaces collapsed, trimmed), or null when it is empty or longer than 80 characters. */
export function normaliseItemName(input: string): string | null {
  const name = input.replace(/\s+/g, ' ').trim();
  return name.length >= 1 && name.length <= MAX_ITEM_NAME ? name : null;
}

// ---------------------------------------------------------------------------
// Where an item is kept (optional)
// ---------------------------------------------------------------------------
/** Must match the items.location check in migration 20261208010000. */
export const LOCATIONS = [
  'top_shelf',
  'middle_shelf',
  'bottom_shelf',
  'crisper',
  'meat_drawer',
  'door_rack',
  'freezer',
  'pantry',
] as const;
export type Location = (typeof LOCATIONS)[number];

/** A stored or chosen location, checked against the list. Anything else means not set (null). */
export function parseLocation(value: unknown): Location | null {
  return typeof value === 'string' && (LOCATIONS as readonly string[]).includes(value) ? (value as Location) : null;
}

/**
 * The amounts offered when a person holds a food on Home and bins it or marks it used up (owner request 2026-12-10):
 * all of it, half, and a quarter (or one piece for counted food). Base units, largest first, no repeats, never zero.
 */
export function portionChoices(balance: number, dimension: Dimension): { part: 'all' | 'half' | 'quarter' | 'one'; base: number }[] {
  if (!(balance > 0)) return [];
  const out: { part: 'all' | 'half' | 'quarter' | 'one'; base: number }[] = [{ part: 'all', base: balance }];
  const add = (part: 'half' | 'quarter' | 'one', base: number) => {
    if (base > 0 && base < balance && !out.some((o) => o.base === base)) out.push({ part, base });
  };
  if (dimension === 'count') {
    add('half', Math.floor(balance / 2));
    add('one', 1);
  } else {
    add('half', Math.round(balance / 2));
    add('quarter', Math.round(balance / 4));
  }
  return out;
}
