// Cook (Bento design): ingredients against the fridge, what "I cooked this" takes, then one transaction
// (cook_recipe). Low items join the shopping list on the server. No calories: there is no nutrition source.
import { useMemo } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { daysUntil, needCount, rankRecipes, rescueValueCents, type IngredientMatch } from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { bento, Card, ListCard, rowStyle, Tag } from '@/components/bento';
import { Button } from '@/components/button';
import { StepScreen } from '@/components/step-screen';
import { toast } from '@/components/toast';
import { useHousehold } from '@/features/household/household';
import { amountText, stockNote } from '@/features/recipes/presentation';
import { RecipeArt } from '@/features/recipes/recipe-art';
import { AddOns } from '@/features/recipes/add-ons';
import { AllergyWarning } from '@/features/recipes/allergy-warning';
import { CookedSheet } from '@/features/recipes/cooked-sheet';
import { useRecipes } from '@/features/recipes/recipes';
import { useCook } from '@/features/recipes/use-cook';
import { formatMoney, quantityText } from '@/features/stock/presentation';
import { useStock } from '@/features/stock/stock';
import { localToday } from '@/lib/dates';

export default function Cook() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const h = useHousehold();
  const r = useRecipes();
  const s = useStock();
  const found = r.find(id);
  const recipe = found?.recipe;
  const { matches, plan, busy, cooked, used, run } = useCook(recipe);
  const today = localToday();
  const soonDays = appConfig.stock.expirySoonDays;
  const ranked = useMemo(
    () => rankRecipes(recipe ? [recipe] : [], s.items, today, soonDays)[0],
    [recipe, s.items, today, soonDays],
  );

  if (!recipe || !ranked) {
    return (
      <StepScreen title="Recipe not found">
        <AppText color="muted">This idea is no longer available. Go back for fresh ideas from your fridge.</AppText>
        <Button
          label="Back"
          variant="secondary"
          onPress={() => (h.isScreen ? router.replace('/fridge-screen') : router.navigate('/recipes'))}
        />
      </StepScreen>
    );
  }

  const missing = matches.filter((m) => m.status === 'missing' || m.status === 'short').map((m) => m.line);
  const ready = matches.length - needCount(matches);
  const saves = rescueValueCents(ranked, new Map(s.items.map((i) => [i.id, i.unitPriceCents])));
  const unitOf = (itemId: string) => s.items.find((i) => i.id === itemId)?.displayUnit;
  const changes = plan.changes
    .map(
      (c) =>
        `${c.item.name} ${quantityText(c.beforeBase, c.item.dimension, unitOf(c.item.id))} to ${quantityText(c.afterBase, c.item.dimension, unitOf(c.item.id))}`,
    )
    .join(', ');
  // Low food joins the shopping list only when the household has that switched on (decision 0026).
  const toList = h.autoAddLowStock ? plan.changes.filter((c) => c.becomesLow).map((c) => c.item.name) : [];

  async function cookedIt() {
    await run();
  }

  function leave() {
    if (h.isScreen) router.navigate('/fridge-screen');
    else router.navigate('/');
  }

  async function addMissing() {
    try {
      await r.addToShopping(missing, recipe!.title);
      toast(`${missing.length} ${missing.length === 1 ? 'item' : 'items'} added to your shopping list`, 'cart');
    } catch (e) {
      Alert.alert('Could not add', (e as Error).message);
    }
  }

  return (
    <StepScreen
      headerRight={
        // Never "checked" on a searched dish that is not safe for everyone (decision 0015).
        found?.warning ? undefined : <Tag text={`Checked for all ${h.people.length}`} tone="lime" icon="shield" pill />
      }
      footer={
        <View style={bento.row}>
          <View style={bento.flex}>
            <Button
              label="Steps"
              variant="secondary"
              leftIcon="steps"
              onPress={() => router.push({ pathname: '/recipe/[id]/steps', params: { id: recipe.id } })}
            />
          </View>
          <View style={bento.flex}>
            <Button
              label={cooked ? 'Updated' : 'I cooked this'}
              variant={cooked ? 'lime' : 'primary'}
              leftIcon="check"
              busy={busy}
              disabled={cooked}
              onPress={cookedIt}
            />
          </View>
        </View>
      }
    >
      {used ? <CookedSheet used={used} onDone={leave} /> : null}
      {found?.warning ? <AllergyWarning warning={found.warning} /> : null}
      <ListCard>
        <RecipeArt recipe={recipe} height={190} iconSize={130} background={colors.tile} />
        <View style={styles.body}>
          <AppText variant="heading">{recipe.title}</AppText>
          <View style={bento.row}>
            <Stat value={`${recipe.minutes}m`} label="Time" />
            <Stat value={String(recipe.servings)} label={recipe.servings === 1 ? 'Serving' : 'Servings'} />
            {saves > 0 ? <Stat value={`~${formatMoney(saves)}`} label="Saves" lime /> : null}
          </View>
        </View>
      </ListCard>

      <View style={bento.between}>
        <AppText variant="mono" color="muted">
          Ingredients in fridge
        </AppText>
        <AppText variant="mono" color="success">{`${ready} / ${matches.length} ready`}</AppText>
      </View>
      <ListCard>
        {matches.map((m, i) => {
          const note = stockNote(m, s.items);
          const soon = isSoon(m, today, soonDays);
          return (
            <View
              key={`${m.line.name}-${i}`}
              style={rowStyle(i)}
              accessible
              accessibilityLabel={`${amountText(m)}. ${note.text}${soon ? '. Expires soon' : ''}`}
            >
              <AppText variant="title" style={bento.flex}>
                {amountText(m)}
              </AppText>
              {note.warn || soon ? (
                <View style={styles.noteTag}>
                  <Tag text={soon && !note.warn ? `${note.text} · soon` : note.text} tone="amber" />
                </View>
              ) : (
                <AppText variant="mono" color="muted" style={styles.note}>
                  {note.text}
                </AppText>
              )}
            </View>
          );
        })}
      </ListCard>

      <AddOns recipe={recipe} />

      <Card style={styles.when}>
        <AppText variant="title">When you mark it cooked</AppText>
        <AppText variant="small">
          {changes ? `${changes}.` : 'Nothing in your fridge changes.'}
          {toList.length ? ` ${toList.join(', ')} will be added to your shopping list.` : ''}
          {plan.notDeducted.length ? ` Not taken off: ${plan.notDeducted.map((l) => l.name).join(', ')}.` : ''}
        </AppText>
      </Card>

      {missing.length > 0 ? (
        <Button
          label={`Add ${missing.length} missing to shopping list`}
          variant="secondary"
          leftIcon="cart"
          onPress={addMissing}
        />
      ) : null}
      <AppText variant="caption" color="muted">
        Always check labels for allergens. Savings are estimates.
      </AppText>
    </StepScreen>
  );
}

function isSoon(m: IngredientMatch, today: string, soonDays: number): boolean {
  const d = m.item ? daysUntil(m.item.expiryDate, today) : null;
  return m.status !== 'missing' && d !== null && d <= soonDays;
}

function Stat({ value, label, lime = false }: { value: string; label: string; lime?: boolean }) {
  return (
    <View style={[styles.stat, lime && { backgroundColor: colors.lime }]}>
      <AppText variant="mono" style={styles.statValue}>
        {value}
      </AppText>
      <AppText variant="mono" color={lime ? 'ink' : 'muted'}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: space.lg, gap: space.md },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    backgroundColor: colors.tile,
    borderRadius: radii.sm,
    paddingVertical: space.md,
  },
  statValue: { fontSize: 14, lineHeight: 18 },
  note: { maxWidth: '50%', textAlign: 'right' },
  noteTag: { maxWidth: '55%' },
  when: { backgroundColor: colors.tile, gap: space.xs },
});
