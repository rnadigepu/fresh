// Unit conversion. Pure functions, no I/O.
// Quantities are stored in a base unit per dimension: grams, millilitres, or count.

export type Dimension = 'mass' | 'volume' | 'count';

export type Unit =
  | 'g' | 'kg' | 'oz' | 'lb'
  | 'ml' | 'l' | 'tsp' | 'tbsp' | 'cup'
  | 'each';

const TABLE: Record<Unit, { dimension: Dimension; toBase: number }> = {
  g: { dimension: 'mass', toBase: 1 },
  kg: { dimension: 'mass', toBase: 1000 },
  oz: { dimension: 'mass', toBase: 28.349523125 },
  lb: { dimension: 'mass', toBase: 453.59237 },
  ml: { dimension: 'volume', toBase: 1 },
  l: { dimension: 'volume', toBase: 1000 },
  tsp: { dimension: 'volume', toBase: 4.92892159375 },
  tbsp: { dimension: 'volume', toBase: 14.78676478125 },
  cup: { dimension: 'volume', toBase: 236.5882365 },
  each: { dimension: 'count', toBase: 1 },
};

export class UnitError extends Error {}

export function dimensionOf(unit: Unit): Dimension {
  return TABLE[unit].dimension;
}

export function baseUnitOf(dimension: Dimension): Unit {
  return dimension === 'mass' ? 'g' : dimension === 'volume' ? 'ml' : 'each';
}

export function toBase(quantity: number, unit: Unit): number {
  if (!Number.isFinite(quantity)) throw new UnitError('Quantity must be a finite number');
  return quantity * TABLE[unit].toBase;
}

export function fromBase(baseQuantity: number, unit: Unit): number {
  return baseQuantity / TABLE[unit].toBase;
}

/** Convert between two units of the same dimension. Throws across dimensions (no density guessing). */
export function convert(quantity: number, from: Unit, to: Unit): number {
  if (TABLE[from].dimension !== TABLE[to].dimension) {
    throw new UnitError(`Cannot convert ${from} to ${to}: different dimensions`);
  }
  return fromBase(toBase(quantity, from), to);
}

/** Round for display only. Never round before storing. */
export function roundForDisplay(value: number, digits = 2): number {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}
