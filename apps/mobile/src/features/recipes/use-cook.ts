// "I cooked this" for one recipe: what it takes from the fridge, and the write. Ids are made once per recipe and
// plan, so pressing again after a dropped connection cannot deduct twice.
import { useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { matchIngredients, planRecipeCook, type CookChange, type FullRecipe } from '@fresh/domain';
import { newCookIds, useRecipes } from '@/features/recipes/recipes';
import { useStock } from '@/features/stock/stock';

export function useCook(recipe: FullRecipe | undefined) {
  const { cook } = useRecipes();
  const { items } = useStock();
  const [busy, setBusy] = useState(false);
  const [cooked, setCooked] = useState(false);
  // What this cook took, kept as it was before the fridge changed, for the success sheet.
  const [used, setUsed] = useState<CookChange[] | null>(null);

  const matches = useMemo(() => (recipe ? matchIngredients(recipe, items) : []), [recipe, items]);
  const plan = useMemo(() => planRecipeCook(matches), [matches]);
  const ids = useMemo(() => newCookIds(plan.lines), [plan]);

  /** Returns true when the fridge was updated. */
  async function run(): Promise<boolean> {
    if (busy || cooked) return false;
    if (plan.lines.length === 0) {
      Alert.alert('Nothing to take', 'None of these ingredients are tracked in your fridge, so nothing changes.');
      return false;
    }
    setBusy(true);
    const changes = plan.changes;
    try {
      await cook(
        ids.cookId,
        plan.lines.map((l, i) => ({ entryId: ids.entryIds[i]!, itemId: l.itemId, deltaBase: l.deltaBase })),
      );
      setUsed(changes);
      setCooked(true);
      return true;
    } catch (e) {
      Alert.alert('Could not update your fridge', (e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { matches, plan, busy, cooked, used, run };
}
