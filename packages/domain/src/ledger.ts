// Append-only stock ledger. Entries are never edited or deleted; mistakes are fixed with a 'correction'.
// All deltas are in the item's base unit (g, ml or each). See units.ts.

import { toBase, dimensionOf } from './units.ts';
import type { Dimension, Unit } from './units.ts';

export type Reason = 'bought' | 'used_up' | 'thrown_away' | 'correction' | 'cooked' | 'scan_confirmed';

export interface LedgerEntry {
  id: string;
  householdId: string;
  itemId: string;
  /** Signed change in base units. Positive adds stock, negative removes it. */
  delta: number;
  reason: Reason;
  /** Optional link, for example the recipe that caused a 'cooked' entry. */
  refId?: string;
  createdBy: string;
  createdAt: string; // ISO 8601, UTC
}

export interface ItemInfo {
  id: string;
  dimension: Dimension;
  /** Alert when stock falls to or below this many base units. */
  lowThreshold: number;
}

export function balance(entries: readonly LedgerEntry[], itemId: string): number {
  let total = 0;
  for (const e of entries) if (e.itemId === itemId) total += e.delta;
  // Guard against floating point dust.
  return Math.abs(total) < 1e-9 ? 0 : total;
}

export function balances(entries: readonly LedgerEntry[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const e of entries) out.set(e.itemId, (out.get(e.itemId) ?? 0) + e.delta);
  for (const [k, v] of out) if (Math.abs(v) < 1e-9) out.set(k, 0);
  return out;
}

export function isLow(item: ItemInfo, currentBalance: number): boolean {
  return currentBalance <= item.lowThreshold;
}

/** Items that crossed from above the threshold to at or below it because of the new entries. */
export function newlyLow(
  items: readonly ItemInfo[],
  before: ReadonlyMap<string, number>,
  after: ReadonlyMap<string, number>,
): ItemInfo[] {
  return items.filter((it) => {
    const b = before.get(it.id) ?? 0;
    const a = after.get(it.id) ?? 0;
    return b > it.lowThreshold && a <= it.lowThreshold;
  });
}

export interface CookLine {
  itemId: string;
  quantity: number;
  unit: Unit;
}

export type CookResult =
  | { ok: true; entries: Omit<LedgerEntry, 'id' | 'createdAt'>[] }
  | { ok: false; shortages: { itemId: string; needed: number; have: number }[] };

/**
 * Build the entries for cooking a recipe. All or nothing: if anything is short, nothing is deducted
 * unless `allowPartial` is set, in which case each item is deducted up to what is in stock.
 * The caller must write all returned entries in ONE database transaction.
 */
export function planCook(args: {
  householdId: string;
  recipeId: string;
  userId: string;
  lines: readonly CookLine[];
  items: ReadonlyMap<string, ItemInfo>;
  currentBalances: ReadonlyMap<string, number>;
  allowPartial?: boolean;
}): CookResult {
  const { householdId, recipeId, userId, lines, items, currentBalances, allowPartial } = args;
  const needByItem = new Map<string, number>();

  for (const line of lines) {
    const item = items.get(line.itemId);
    if (!item) throw new Error(`Unknown item ${line.itemId}`);
    if (dimensionOf(line.unit) !== item.dimension) {
      throw new Error(`Unit ${line.unit} does not match item ${line.itemId}`);
    }
    if (line.quantity < 0) throw new Error('Quantity cannot be negative');
    needByItem.set(line.itemId, (needByItem.get(line.itemId) ?? 0) + toBase(line.quantity, line.unit));
  }

  const shortages: { itemId: string; needed: number; have: number }[] = [];
  for (const [itemId, needed] of needByItem) {
    const have = currentBalances.get(itemId) ?? 0;
    if (needed > have + 1e-9) shortages.push({ itemId, needed, have });
  }
  if (shortages.length > 0 && !allowPartial) return { ok: false, shortages };

  const entries: Omit<LedgerEntry, 'id' | 'createdAt'>[] = [];
  for (const [itemId, needed] of needByItem) {
    const have = currentBalances.get(itemId) ?? 0;
    const take = Math.min(needed, Math.max(have, 0));
    if (take > 0) {
      entries.push({ householdId, itemId, delta: -take, reason: 'cooked', refId: recipeId, createdBy: userId });
    }
  }
  return { ok: true, entries };
}
