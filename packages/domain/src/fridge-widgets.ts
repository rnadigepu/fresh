// Widgets people put on the Home fridge door (owner request 2026-12-18, decision 0025): small pads like the sticky
// note that show something useful at a glance. Each can be moved on the door and hidden from Settings. This file
// holds the rules: which widgets exist, how their saved state is read, where one starts, and what each shows.
import { dropOnDoor, greetingPanel, type Box, type DoorPanel } from './fridge-look.ts';
import { daysUntil, type StockItem } from './stock.ts';

/** Widgets in the order they are placed on a door nobody has arranged yet. */
export const WIDGETS = ['eat'] as const;
export type WidgetKind = (typeof WIDGETS)[number];

/** A widget's saved state. x and y null means nobody has moved it, so it starts where widgetHome puts it. */
export interface WidgetSpot {
  x: number | null;
  y: number | null;
  hidden: boolean;
}

const fraction = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1 ? Math.round(v * 10000) / 10000 : null;

/**
 * The saved widgets column, checked: every known widget gets a state (shown and unmoved when missing or garbled);
 * anything unknown is dropped. A place is kept only when both x and y are fractions of the front.
 */
export function readWidgets(raw: unknown): Record<WidgetKind, WidgetSpot> {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const out = {} as Record<WidgetKind, WidgetSpot>;
  for (const kind of WIDGETS) {
    const v = src[kind];
    const o = v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
    const x = fraction(o.x);
    const y = fraction(o.y);
    const placed = x !== null && y !== null;
    out[kind] = { x: placed ? x : null, y: placed ? y : null, hidden: o.hidden === true };
  }
  return out;
}

function overlaps(a: Box, b: Box): boolean {
  const e = 1e-6;
  return a.x < b.x + b.w - e && a.x + a.w > b.x + e && a.y < b.y + b.h - e && a.y + a.h > b.y + e;
}

/**
 * Where a widget starts before anyone moves it: the first spot, wholly on one door, that covers nothing already on
 * the door (`taken`: magnets, the note, other widgets) and stays off `keepClear` (the "Open fridge" button). Fridge
 * doors other than the greeting's are tried first, scanning down from the top, right side first. When the door is
 * full it goes where the scan started, overlapping, rather than off the fridge.
 */
export function widgetHome(
  panels: readonly DoorPanel[],
  size: { w: number; h: number },
  taken: readonly Box[],
  keepClear?: Box,
): { x: number; y: number } {
  const hello = greetingPanel(panels);
  const all = panels.map((p, i) => ({ p, i }));
  const order = [
    ...all.filter(({ p, i }) => i !== hello && p.kind === 'fridge'),
    ...all.filter(({ p, i }) => i !== hello && p.kind !== 'fridge'),
    ...all.filter(({ i }) => i === hello),
  ];
  const blocked = keepClear ? [...taken, keepClear] : [...taken];
  let first: Box | null = null;
  const STEP = 0.02;
  for (const { p, i } of order) {
    // The greeting's own door keeps its top for "Welcome back".
    const top = p.y + (i === hello ? p.h * 0.3 : 0.02);
    for (let y = top; y + size.h <= p.y + p.h + 1e-9; y += STEP) {
      for (const x of [p.x + p.w - size.w - 0.03, p.x + 0.03, p.x + (p.w - size.w) / 2]) {
        const spot = dropOnDoor(panels, { x, y, ...size });
        first ??= spot;
        if (!blocked.some((b) => overlaps(spot, b))) return { x: spot.x, y: spot.y };
      }
    }
  }
  return first ? { x: first.x, y: first.y } : { x: 0, y: 0 };
}

/**
 * The "Eat me first" magnet: the food in stock that goes off soonest, today included. Food already past its date is
 * never suggested (the app does not tell anyone to eat it). Ties go to the name, so the magnet holds still.
 */
export function eatFirst(items: readonly StockItem[], today: string): { item: StockItem; days: number } | null {
  let best: { item: StockItem; days: number } | null = null;
  for (const item of items) {
    if (item.balance <= 0) continue;
    const days = daysUntil(item.expiryDate, today);
    if (days === null || days < 0) continue;
    if (!best || days < best.days || (days === best.days && item.name.localeCompare(best.item.name) < 0)) {
      best = { item, days };
    }
  }
  return best;
}

/** Food in stock whose date is today, by name. Food past its date is left out, like on the magnet. */
export function eatToday(items: readonly StockItem[], today: string): StockItem[] {
  return items
    .filter((i) => i.balance > 0 && daysUntil(i.expiryDate, today) === 0)
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** "Milk", "Milk and Spinach", or "Milk and 2 more". */
export function shortNames(names: readonly string[]): string {
  if (names.length <= 2) return names.join(' and ');
  return `${names[0]} and ${names.length - 1} more`;
}

/** The days line on the magnet: "Today", "Tomorrow" or "3 days". */
export function eatFirstWhen(days: number): string {
  if (days <= 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `${days} days`;
}
