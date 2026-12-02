// Rules for fridge screen mode (Milestone 7): what the always-on screen shows, when it dims, how it shifts to
// limit burn-in, and how it reports sync. Pure: the clock and the network state come in as arguments.
import { isLow } from './ledger.ts';
import { daysUntil, type StockItem } from './stock.ts';

/** Edits made while offline, waiting to be sent. Each keeps its own id, so sending twice cannot apply twice. */
export interface PendingChange {
  entryId: string;
  itemId: string;
  /** Base units. */
  delta: number;
  reason: 'bought' | 'used_up' | 'thrown_away';
}

/** Stock as the screen should show it: the last synced balance plus edits not sent yet. Never below zero. */
export function withPending<T extends StockItem>(items: readonly T[], pending: readonly PendingChange[]): T[] {
  if (pending.length === 0) return [...items];
  const add = new Map<string, number>();
  for (const p of pending) add.set(p.itemId, (add.get(p.itemId) ?? 0) + p.delta);
  return items.map((i) => (add.has(i.id) ? { ...i, balance: Math.max(0, i.balance + add.get(i.id)!) } : i));
}

export interface FridgeScreenSummary<T extends StockItem> {
  /** The item to use first: in stock, expiring soonest (expired items included, they still need a decision). */
  useFirst: (T & { daysLeft: number }) | null;
  /** Items at or below their low level, most urgent (emptiest compared with its limit) first. */
  runningLow: T[];
}

export function fridgeScreenSummary<T extends StockItem>(
  items: readonly T[],
  today: string,
  maxLow = 4,
): FridgeScreenSummary<T> {
  const dated = items
    .filter((i) => i.balance > 0 && daysUntil(i.expiryDate, today) !== null)
    .sort((a, b) => daysUntil(a.expiryDate, today)! - daysUntil(b.expiryDate, today)! || a.name.localeCompare(b.name));
  const first = dated[0];
  const ratio = (i: T) => (i.lowThreshold > 0 ? i.balance / i.lowThreshold : 0);
  const runningLow = items
    .filter((i) => isLow({ id: i.id, dimension: i.dimension, lowThreshold: i.lowThreshold }, i.balance))
    .sort((a, b) => ratio(a) - ratio(b) || a.name.localeCompare(b.name))
    .slice(0, maxLow);
  return {
    useFirst: first ? { ...first, daysLeft: daysUntil(first.expiryDate, today)! } : null,
    runningLow,
  };
}

/** Night hours dim the screen. Default 22:00 to 06:00 local time; a touch wakes it for a while. */
export function isNight(hour: number, start = 22, end = 6): boolean {
  return start > end ? hour >= start || hour < end : hour >= start && hour < end;
}

/**
 * A small offset that changes every few minutes, so the same pixels are not lit all day (OLED burn-in).
 * Walks a fixed loop of positions within ±max pixels.
 */
export function burnInOffset(minutesSinceStart: number, everyMinutes = 3, max = 4): { x: number; y: number } {
  const steps: [number, number][] = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 1],
    [-1, 0],
    [-1, -1],
    [0, -1],
    [1, -1],
  ];
  const n = Math.floor(Math.max(0, minutesSinceStart) / everyMinutes) % steps.length;
  const [x, y] = steps[n]!;
  return { x: x * max, y: y * max };
}

export type SyncState = 'synced' | 'syncing' | 'offline';

/**
 * Synced: live connection, nothing waiting, and a refresh within the last few minutes.
 * Offline: no live connection, or nothing heard for longer than that. Otherwise (edits waiting) syncing.
 */
export function syncState(args: {
  connected: boolean;
  lastSyncedAt: number | null;
  now: number;
  pending: number;
  staleAfterMs?: number;
}): SyncState {
  const { connected, lastSyncedAt, now, pending, staleAfterMs = 5 * 60_000 } = args;
  const fresh = lastSyncedAt !== null && now - lastSyncedAt <= staleAfterMs;
  if (!connected || !fresh) return 'offline';
  return pending > 0 ? 'syncing' : 'synced';
}
