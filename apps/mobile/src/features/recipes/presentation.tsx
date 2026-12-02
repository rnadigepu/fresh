// Ingredient wording. Matching, ranking and cooking rules come from @fresh/domain.
import type { IngredientMatch } from '@fresh/domain';
import { quantityText, unitLabel } from '@/features/stock/presentation';
import type { Item } from '@/features/stock/stock';

/** "2 eggs", "50 g cheddar", "salt" (to taste). */
export function amountText(m: IngredientMatch): string {
  const { quantity, unit, name } = m.line;
  if (quantity === null || unit === null) return name;
  const q = quantity.toLocaleString(undefined, { maximumFractionDigits: 2 });
  return unit === 'each' ? `${q} ${name}` : `${q} ${unitLabel[unit]} ${name}`;
}

/** What the fridge has of an ingredient, or what is missing. */
export function stockNote(m: IngredientMatch, items: readonly Item[]): { text: string; warn: boolean } {
  const item = m.item ? items.find((i) => i.id === m.item!.id) : undefined;
  const have = item ? quantityText(item.balance, item.dimension, item.displayUnit) : '';
  switch (m.status) {
    case 'have':
      return m.needBase !== null && item && item.balance - m.needBase <= 1e-9
        ? { text: `Last ${have}`, warn: true }
        : { text: `Have ${have}`, warn: false };
    case 'short':
      return { text: `Only ${have}`, warn: true };
    case 'unmeasured':
      return { text: `Have ${have}`, warn: false };
    case 'pantry':
      return { text: 'Pantry', warn: false };
    case 'missing':
      return { text: 'Not in fridge', warn: true };
  }
}
