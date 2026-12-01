// Rules for photo scans (fridge and receipt). The AI's answer is untrusted input: everything is checked,
// tidied and flagged here before a person confirms it. Pure: no clock, no network.
import { dimensionOf, toBase, type Dimension, type Unit } from './units.ts';

export const CATEGORIES = ['produce', 'dairy', 'meat', 'bakery', 'pantry', 'frozen', 'drinks', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];

const SCAN_UNITS: readonly Unit[] = ['g', 'kg', 'ml', 'l', 'each'];
const MAX_LINES = 60;
const CHECK_BELOW_CONFIDENCE = 0.7;

/** Typical days in the fridge, used only when the scan gives no date. Always shown as an estimate. */
const SHELF_LIFE: Record<Category, number | null> = {
  produce: 5,
  dairy: 7,
  meat: 3,
  bakery: 4,
  pantry: null,
  frozen: 90,
  drinks: 14,
  other: null,
};

export function defaultShelfLifeDays(category: Category): number | null {
  return SHELF_LIFE[category];
}

export interface ScanLine {
  name: string;
  quantity: number;
  unit: Unit;
  category: Category;
  /** 0 to 1, as reported by the model and clamped. */
  confidence: number;
  priceCents: number | null;
  expiresInDays: number | null;
  /** True when expiresInDays is our estimate by category, not read from the item. */
  expiryIsEstimate: boolean;
  /** Shown with a "Check" badge: low confidence or a value we had to guess. */
  needsCheck: boolean;
}

export interface ScanResult {
  lines: ScanLine[];
  store: string | null;
  totalCents: number | null;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const str = (v: unknown): string | null => (typeof v === 'string' ? v : null);
const cents = (v: unknown): number | null => {
  const n = num(v);
  return n !== null && n > 0 && n < 100000 ? Math.round(n * 100) : null;
};

/** Checks and tidies the model's answer. Anything malformed is dropped or corrected and flagged. */
export function normaliseScanResult(raw: unknown): ScanResult {
  const root = isObj(raw) ? raw : {};
  const items = Array.isArray(root.items) ? root.items : [];
  const lines: ScanLine[] = [];
  for (const it of items) {
    if (lines.length >= MAX_LINES) break;
    if (!isObj(it)) continue;
    const name = (str(it.name) ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!name) continue;

    const rawUnit = str(it.unit);
    const unitOk = rawUnit !== null && (SCAN_UNITS as readonly string[]).includes(rawUnit);
    const unit: Unit = unitOk ? (rawUnit as Unit) : 'each';

    const q = num(it.quantity);
    const quantityOk = q !== null && q > 0 && q < 100000;
    const quantity = quantityOk ? q : 1;

    const rawCat = str(it.category);
    const category: Category = (CATEGORIES as readonly string[]).includes(rawCat ?? '') ? (rawCat as Category) : 'other';

    const c = num(it.confidence);
    const confidence = c === null ? 0 : Math.min(1, Math.max(0, c));

    const d = num(it.expiresInDays);
    const dayOk = d !== null && Number.isInteger(d) && d >= 0 && d <= 365;
    const fallback = defaultShelfLifeDays(category);

    lines.push({
      name,
      quantity,
      unit,
      category,
      confidence,
      priceCents: cents(it.price),
      expiresInDays: dayOk ? d : fallback,
      expiryIsEstimate: !dayOk && fallback !== null,
      needsCheck: confidence < CHECK_BELOW_CONFIDENCE || !quantityOk || !unitOk,
    });
  }
  const store = (str(root.store) ?? '').trim().slice(0, 80) || null;
  return { lines, store, totalCents: cents(root.total) };
}

// ---------------------------------------------------------------------------
// Matching a scanned name to an item already in the fridge
// ---------------------------------------------------------------------------
const SIZE_TOKEN = /^(x?\d+([.,]\d+)?x?(g|kg|ml|l|lt|ltr|pk|pack|ct)?|g|kg|ml|l|pk|pack|x)$/;

function stemWord(w: string): string {
  if (w.length > 4 && w.endsWith('ies')) return `${w.slice(0, -3)}y`;
  if (w.length > 4 && /(oes|ches|shes|xes)$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}

/** The words that name the food, without sizes or counts ("Milk 1L" -> ["milk"]). */
export function nameTokens(name: string): string[] {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9., ]/g, ' ')
    .split(/\s+/)
    .filter((t) => t && !SIZE_TOKEN.test(t))
    .map((t) => stemWord(t.replace(/[.,]/g, '')))
    .filter(Boolean)
    .sort();
}

/** Same food words (ignoring sizes, case and plurals) means the same item. Anything else is a new item. */
export function matchExistingItem<T extends { id: string; name: string }>(scannedName: string, items: readonly T[]): T | null {
  const key = nameTokens(scannedName).join(' ');
  if (!key) return null;
  return items.find((i) => nameTokens(i.name).join(' ') === key) ?? null;
}

// ---------------------------------------------------------------------------
// A confirmed line becomes a stock change
// ---------------------------------------------------------------------------
export type ScanPlan =
  | { kind: 'restock'; itemId: string; deltaBase: number }
  | { kind: 'new'; dimension: Dimension; displayUnit: Unit; quantityBase: number };

/** Restock the matched item when the units are compatible; otherwise add a new item in the scanned unit. */
export function planScanLine(line: ScanLine, match: { id: string; dimension: Dimension } | null): ScanPlan {
  const dimension = dimensionOf(line.unit);
  const quantityBase = toBase(line.quantity, line.unit);
  if (match && match.dimension === dimension) return { kind: 'restock', itemId: match.id, deltaBase: quantityBase };
  return { kind: 'new', dimension, displayUnit: line.unit, quantityBase };
}

export function scanSummary(lines: readonly ScanLine[]): { count: number; needsCheck: string[] } {
  return { count: lines.length, needsCheck: lines.filter((l) => l.needsCheck).map((l) => l.name) };
}
