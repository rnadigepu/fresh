// Cook (design 11): ingredients against the fridge, exactly what "I cooked this" will take, then one
// transaction (cook_recipe). Low items join the shopping list on the server. No calories yet (owner decision).
import { useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { matchIngredients, planRecipeCook, rankRecipes, recipeDiets, type IngredientStatus } from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { StepScreen } from '@/components/step-screen';
import { dietLabel } from '@/features/household/labels';
import { newCookIds, useRecipes } from '@/features/recipes/recipes';
import { amountText, HeroCard, InfoChip, stockNote } from '@/features/recipes/presentation';
import { quantityText } from '@/features/stock/presentation';
import { useStock } from '@/features/stock/stock';
import { localToday } from '@/lib/dates';

export default function Cook() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = useRecipes();
  const s = useStock();
  const recipe = r.recipes.find((x) => x.id === id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const matches = useMemo(() => (recipe ? matchIngredients(recipe, s.items) : []), [recipe, s.items]);
  const plan = useMemo(() => planRecipeCook(matches), [matches]);
  // Ids for this attempt: made once per plan, so pressing again after a dropped connection cannot deduct twice.
  const ids = useMemo(() => newCookIds(plan.lines), [plan]);
  const isBest = useMemo(() => {
    const ranked = rankRecipes(r.recipes, s.items, localToday(), appConfig.stock.expirySoonDays);
    return ranked[0]?.recipe.id === id;
  }, [r.recipes, s.items, id]);

  if (!recipe) {
    return (
      <StepScreen title="Recipe not found">
        <AppText color="muted">This idea is no longer available. Go back for fresh ideas from your fridge.</AppText>
        <Button label="Back to recipes" variant="secondary" onPress={() => router.navigate('/recipes')} />
      </StepScreen>
    );
  }

  const missing = matches.filter((m) => m.status === 'missing' || m.status === 'short').map((m) => m.line);
  const used = new Set(matches.filter((m) => m.item && m.status !== 'missing').map((m) => m.item!.id)).size;
  const diet = recipeDiets(recipe)[0];

  const summary = plan.changes
    .map((c) => {
      const unit = s.items.find((i) => i.id === c.item.id)?.displayUnit;
      return `${c.item.name} ${quantityText(c.beforeBase, c.item.dimension, unit)} to ${quantityText(c.afterBase, c.item.dimension, unit)}`;
    })
    .join(', ');
  const toList = plan.changes.filter((c) => c.becomesLow).map((c) => c.item.name);

  async function cooked() {
    if (plan.lines.length === 0) {
      Alert.alert('Nothing to take', 'None of these ingredients are tracked in your fridge, so nothing changes.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await r.cook(
        ids.cookId,
        plan.lines.map((l, i) => ({ entryId: ids.entryIds[i]!, itemId: l.itemId, deltaBase: l.deltaBase })),
      );
      router.navigate('/recipes');
      Alert.alert('Enjoy your meal', 'Your fridge is updated.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function addMissing() {
    try {
      await r.addToShopping(missing, recipe!.title);
      Alert.alert('Added', `${missing.length} ${missing.length === 1 ? 'item' : 'items'} added to your shopping list.`);
    } catch (e) {
      Alert.alert('Could not add', (e as Error).message);
    }
  }

  return (
    <StepScreen
      headerLabel={isBest ? 'Best match for your fridge' : 'Recipe'}
      footer={
        <>
          <Button
            label="See the steps"
            onPress={() => router.push({ pathname: '/recipe/[id]/steps', params: { id: recipe.id } })}
          />
          <Button label="I cooked this" variant="secondary" onPress={cooked} busy={busy} />
        </>
      }
    >
      <HeroCard pill={`${recipe.servings} ${recipe.servings === 1 ? 'serving' : 'servings'}`} title={recipe.title} />

      <View style={styles.chips}>
        {diet ? <InfoChip tone="ok">{dietLabel[diet]}</InfoChip> : null}
        <InfoChip>{recipe.minutes} min</InfoChip>
        <InfoChip>Uses {used} of your items</InfoChip>
      </View>

      <View style={styles.card}>
        <AppText variant="title" style={styles.cardTitle}>
          Ingredients
        </AppText>
        {matches.map((m, i) => {
          const note = stockNote(m, s.items);
          return (
            <View
              key={`${m.line.name}-${i}`}
              style={styles.line}
              accessible
              accessibilityLabel={`${amountText(m)}. ${statusLabel[m.status]}. ${note.text}`}
            >
              <StatusDot status={m.status} />
              <View style={styles.flex}>
                <AppText style={styles.amount}>{amountText(m)}</AppText>
                <AppText variant="caption" color={note.warn ? 'tomato' : 'muted'} style={note.warn && styles.bold}>
                  {note.text}
                </AppText>
              </View>
            </View>
          );
        })}
      </View>

      <View style={styles.when}>
        <AppText variant="title" style={{ color: colors.basil }}>
          When you mark it cooked
        </AppText>
        <AppText style={{ color: colors.basil }}>
          {summary ? `${summary}.` : 'Nothing in your fridge changes.'}
          {toList.length ? ` ${toList.join(', ')} will be added to your shopping list.` : ''}
          {plan.notDeducted.length ? ` Not taken off: ${plan.notDeducted.map((l) => l.name).join(', ')}.` : ''}
        </AppText>
      </View>

      {missing.length > 0 ? (
        <Button label={`Add ${missing.length} missing to shopping list`} variant="text" onPress={addMissing} />
      ) : null}

      <AppText variant="caption" color="muted">
        Always check labels for allergens.
      </AppText>
      {error ? (
        <AppText color="tomato" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </StepScreen>
  );
}

// Read aloud with each ingredient, so the status is not shown by colour alone.
const statusLabel: Record<IngredientStatus, string> = {
  have: 'In your fridge',
  unmeasured: 'In your fridge',
  short: 'Not enough',
  missing: 'Missing',
  pantry: 'Kitchen staple',
};

function StatusDot({ status }: { status: IngredientStatus }) {
  const ok = status === 'have' || status === 'unmeasured';
  const bg = ok ? colors.basil : status === 'pantry' ? colors.border : colors.warnTint;
  return (
    <View aria-hidden style={[styles.dot, { backgroundColor: bg }]}>
      {ok ? (
        <Svg width={16} height={16} viewBox="0 0 24 24" aria-hidden>
          <Path d="M5 12.5l4.5 4.5L19 7.5" stroke={colors.cream} strokeWidth={3} fill="none" strokeLinecap="round" />
        </Svg>
      ) : status === 'pantry' ? null : (
        <AppText style={styles.bang}>!</AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.lg + 8,
    padding: space.xl,
    gap: space.xs,
  },
  cardTitle: { paddingBottom: space.sm },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    paddingVertical: space.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  amount: { fontSize: 19 },
  flex: { flex: 1, gap: 2 },
  bold: { fontWeight: '700' },
  dot: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  bang: { fontWeight: '700', color: colors.ink },
  when: { backgroundColor: colors.okTint, borderRadius: radii.lg + 8, padding: space.xl, gap: space.sm },
});
