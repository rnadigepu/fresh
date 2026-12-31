// Savings and waste: what food was worth when it was used or thrown away. Every money figure is an estimate.
// Prices: a receipt price wins; otherwise a typical-price estimate (owner decision 2026-12-02). Items without any
// price still count in amounts. Pure: dates come in as local 'YYYY-MM-DD' strings, no clock.
import type { Reason } from './ledger.ts';
import { bestDisplay } from './stock.ts';
import type { Dimension } from './units.ts';

// ---------------------------------------------------------------------------
// Typical-price estimates from the model
// ---------------------------------------------------------------------------
/** The model prices per kg, per litre or per item; we store cents per g, per ml or per item. */
export const PRICE_UNIT: Record<Dimension, 'kg' | 'litre' | 'item'> = { mass: 'kg', volume: 'litre', count: 'item' };

// Plausible range per price unit, in whole currency units. Outside it the estimate is dropped, not stored.
const PRICE_RANGE: Record<Dimension, [number, number]> = { mass: [0.2, 300], volume: [0.2, 200], count: [0.05, 100] };

export interface PriceEstimate {
  itemId: string;
  unitPriceCents: number;
}

/** Checks the model's estimates: known item ids only, once each, plausible numbers only. */
export function normalisePriceEstimates(
  raw: unknown,
  items: readonly { id: string; dimension: Dimension }[],
): PriceEstimate[] {
  const list =
    typeof raw === 'object' && raw !== null && Array.isArray((raw as { prices?: unknown }).prices)
      ? (raw as { prices: unknown[] }).prices
      : [];
  const byId = new Map(items.map((i) => [i.id, i]));
  const out = new Map<string, PriceEstimate>();
  for (const p of list) {
    if (typeof p !== 'object' || p === null) continue;
    const { itemId, price } = p as { itemId?: unknown; price?: unknown };
    const item = typeof itemId === 'string' ? byId.get(itemId) : undefined;
    if (!item || out.has(item.id) || typeof price !== 'number' || !Number.isFinite(price)) continue;
    const [lo, hi] = PRICE_RANGE[item.dimension];
    if (price < lo || price > hi) continue;
    const cents = item.dimension === 'count' ? price * 100 : (price * 100) / 1000;
    out.set(item.id, { itemId: item.id, unitPriceCents: Math.round(cents * 10000) / 10000 });
  }
  return [...out.values()];
}

// ---------------------------------------------------------------------------
// Savings and waste
// ---------------------------------------------------------------------------
export interface SavingsEntry {
  itemId: string;
  /** Base units; negative when food left the fridge. */
  delta: number;
  reason: Reason;
  /** Local date the change happened, 'YYYY-MM-DD'. */
  date: string;
  /** Groups the entries of one cooking ("I cooked this"). */
  refId: string | null;
}

/**
 * Leaves out changes that were undone, and the corrections that undid them, so food put back in the fridge counts as
 * neither saved nor wasted. An undo is a correction whose refId is the entry it undoes (undo_stock_take).
 */
export function withoutUndone<T extends { id: string; reason: Reason; refId: string | null }>(
  entries: readonly T[],
): T[] {
  const ids = new Set(entries.map((e) => e.id));
  const undone = new Set(entries.flatMap((e) => (e.reason === 'correction' && e.refId ? [e.refId] : [])));
  return entries.filter(
    (e) => !undone.has(e.id) && !(e.reason === 'correction' && e.refId !== null && ids.has(e.refId)),
  );
}

export interface PricedItem {
  id: string;
  dimension: Dimension;
  unitPriceCents: number | null;
  priceIsEstimate: boolean;
}

export interface Amounts {
  mass: number;
  volume: number;
  count: number;
}

export interface Tally {
  cents: number;
  amounts: Amounts;
  /** Some of the money comes from typical-price estimates rather than receipts. */
  usesEstimates: boolean;
  /** Entries counted in amounts only, because the item has no price yet. */
  unpriced: number;
}

const SAVED: readonly Reason[] = ['used_up', 'cooked'];
const WASTED: readonly Reason[] = ['thrown_away'];

function tally(
  entries: readonly SavingsEntry[],
  items: ReadonlyMap<string, PricedItem>,
  reasons: readonly Reason[],
): Tally {
  const t: Tally = { cents: 0, amounts: { mass: 0, volume: 0, count: 0 }, usesEstimates: false, unpriced: 0 };
  for (const e of entries) {
    const item = items.get(e.itemId);
    if (!item || !reasons.includes(e.reason) || e.delta >= 0) continue;
    const amount = -e.delta;
    t.amounts[item.dimension] += amount;
    if (item.unitPriceCents === null) {
      t.unpriced += 1;
    } else {
      t.cents += amount * item.unitPriceCents;
      if (item.priceIsEstimate) t.usesEstimates = true;
    }
  }
  t.cents = Math.round(t.cents);
  return t;
}

const toMap = (items: readonly PricedItem[]) => new Map(items.map((i) => [i.id, i]));
const inRange = (d: string, from: string, to: string) => d >= from && d <= to;

/** Shift a 'YYYY-MM-DD' date by whole days (calendar arithmetic, no time zones). */
export function shiftDate(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return t.toISOString().slice(0, 10);
}

/** This month so far: money and food saved (used up or cooked) and wasted (thrown away). */
export function monthSavings(entries: readonly SavingsEntry[], items: readonly PricedItem[], today: string) {
  const from = `${today.slice(0, 7)}-01`;
  const month = entries.filter((e) => inRange(e.date, from, today));
  const map = toMap(items);
  return { saved: tally(month, map, SAVED), wasted: tally(month, map, WASTED) };
}

export interface WasteWeek {
  from: string;
  to: string;
  cents: number;
  amounts: Amounts;
}

/**
 * Waste for the last `weeks` seven-day windows, oldest first; the last one ends today.
 * changePercent compares the latest week with the average of the earlier ones (negative = less waste).
 * null when there is nothing to compare with.
 */
export function weeklyWaste(
  entries: readonly SavingsEntry[],
  items: readonly PricedItem[],
  today: string,
  weeks = 4,
): { weeks: WasteWeek[]; changePercent: number | null } {
  const map = toMap(items);
  const list: WasteWeek[] = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const to = shiftDate(today, -7 * w);
    const from = shiftDate(to, -6);
    const t = tally(
      entries.filter((e) => inRange(e.date, from, to)),
      map,
      WASTED,
    );
    list.push({ from, to, cents: t.cents, amounts: t.amounts });
  }
  const earlier = list.slice(0, -1).map((w) => w.cents);
  const avg = earlier.length ? earlier.reduce((a, b) => a + b, 0) / earlier.length : 0;
  const last = list[list.length - 1]!.cents;
  const changePercent = avg > 0 ? Math.round(((last - avg) / avg) * 100) : null;
  return { weeks: list, changePercent };
}

/** "1.2 kg, 500 ml and 6 items" (empty string when nothing). */
export function amountsText(a: Amounts): string {
  const parts: string[] = [];
  const fmt = (v: number) => v.toLocaleString('en', { maximumFractionDigits: 1 });
  if (a.mass > 0) {
    const d = bestDisplay(a.mass, 'mass');
    parts.push(`${fmt(d.value)} ${d.unit}`);
  }
  if (a.volume > 0) {
    const d = bestDisplay(a.volume, 'volume');
    parts.push(`${fmt(d.value)} ${d.unit === 'l' ? 'L' : d.unit}`);
  }
  if (a.count > 0) parts.push(`${fmt(a.count)} ${a.count === 1 ? 'item' : 'items'}`);
  return parts.length <= 1 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

/** Food saved (used up or cooked) between two dates, both included. */
export function savedBetween(
  entries: readonly SavingsEntry[],
  items: readonly PricedItem[],
  from: string,
  to: string,
): Tally {
  return tally(
    entries.filter((e) => inRange(e.date, from, to)),
    toMap(items),
    SAVED,
  );
}

/** How many different items were rescued (used up or cooked) between two dates. */
export function rescuedCount(entries: readonly SavingsEntry[], from: string, to: string): number {
  return new Set(
    entries.filter((e) => e.delta < 0 && SAVED.includes(e.reason) && inRange(e.date, from, to)).map((e) => e.itemId),
  ).size;
}

/** Value rescued in each of the last seven-day windows, oldest first; the last one ends today. */
export function weeklyRescued(
  entries: readonly SavingsEntry[],
  items: readonly PricedItem[],
  today: string,
  weeks = 4,
): number[] {
  return Array.from({ length: weeks }, (_, i) => {
    const to = shiftDate(today, -7 * (weeks - 1 - i));
    return savedBetween(entries, items, shiftDate(to, -6), to).cents;
  });
}

/**
 * This month so far against the same days of last month, as a percentage. null when last month has nothing to
 * compare with. Day 31 is compared with the last day of a shorter month.
 */
export function changeFromLastMonth(
  entries: readonly SavingsEntry[],
  items: readonly PricedItem[],
  today: string,
): number | null {
  const thisStart = `${today.slice(0, 7)}-01`;
  const lastEndOfMonth = shiftDate(thisStart, -1);
  const lastStart = `${lastEndOfMonth.slice(0, 7)}-01`;
  const sameDay = `${lastEndOfMonth.slice(0, 7)}-${today.slice(8)}`;
  const lastEnd = sameDay > lastEndOfMonth ? lastEndOfMonth : sameDay;
  const before = savedBetween(entries, items, lastStart, lastEnd).cents;
  if (before <= 0) return null;
  return Math.round(((savedBetween(entries, items, thisStart, today).cents - before) / before) * 100);
}

export interface Rescue {
  itemId: string;
  reason: Reason;
  date: string;
  /** null when the item has no price yet. */
  cents: number | null;
}

/** The latest food used up or cooked, newest first. */
export function recentRescues(entries: readonly SavingsEntry[], items: readonly PricedItem[], max = 5): Rescue[] {
  const map = toMap(items);
  return entries
    .filter((e) => e.delta < 0 && SAVED.includes(e.reason) && map.has(e.itemId))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, max)
    .map((e) => {
      const price = map.get(e.itemId)!.unitPriceCents;
      return {
        itemId: e.itemId,
        reason: e.reason,
        date: e.date,
        cents: price === null ? null : Math.round(-e.delta * price),
      };
    });
}
