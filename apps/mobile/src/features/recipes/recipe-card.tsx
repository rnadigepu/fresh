// A recipe idea card (Bento design), used on Home and Recipes. The picture is a Pexels stock photo of a similar dish
// when one was found, otherwise the recipe's food icon. Calories are left out: there is no source for them.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { haveAndNeed, rescueValueCents, type RankedRecipe, type SearchWarning } from '@fresh/domain';
import { colors, fonts, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { bento, ListCard, Tag } from '@/components/bento';
import { Button } from '@/components/button';
import { PressScale } from '@/components/press-scale';
import { AllergyWarning, warningLines } from '@/features/recipes/allergy-warning';
import { CookedSheet } from '@/features/recipes/cooked-sheet';
import { RecipeArt } from '@/features/recipes/recipe-art';
import { useCook } from '@/features/recipes/use-cook';
import { formatMoney } from '@/features/stock/presentation';
import { useStock } from '@/features/stock/stock';

/** "Uses Baby Spinach · Saves ~$3.50 · 2 add-on ideas" */
export function useSummary(r: RankedRecipe): string {
  const { items } = useStock();
  const cents = rescueValueCents(r, new Map(items.map((i) => [i.id, i.unitPriceCents])));
  const uses = r.usesExpiring[0]?.name ?? (r.usesItems ? `${r.usesItems} of your items` : null);
  return [
    uses ? `Uses ${uses}` : 'Nothing from your fridge',
    cents > 0 ? `Saves ~${formatMoney(cents)}` : null,
    r.need > 0 ? `Need ${r.need} more` : null,
    r.recipe.addOns.length
      ? `${r.recipe.addOns.length} add-on ${r.recipe.addOns.length === 1 ? 'idea' : 'ideas'}`
      : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

export function RecipeCard({
  ranked,
  first = false,
  lists = false,
  warning = null,
}: {
  ranked: RankedRecipe;
  first?: boolean;
  /** Show what you have and what you need to buy (search results). */
  lists?: boolean;
  /** A searched dish that is not safe for everyone: shown above the picture (decision 0015). */
  warning?: SearchWarning | null;
}) {
  const { recipe } = ranked;
  const { busy, cooked, used, run } = useCook(recipe);
  const [sheetDone, setSheetDone] = useState(false);
  const summary = useSummary(ranked);
  const open = () => router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } });
  const { have, need } = haveAndNeed(ranked.matches);
  return (
    <ListCard>
      {used && !sheetDone ? <CookedSheet used={used} onDone={() => setSheetDone(true)} /> : null}
      {warning ? <AllergyWarning warning={warning} compact /> : null}
      <PressScale
        accessibilityRole="button"
        accessibilityLabel={`${recipe.title}, ${recipe.minutes} minutes. ${warning ? `Not safe for everyone. ${warningLines(warning).join(' ')} ` : ''}${summary}`}
        onPress={open}
      >
        <RecipeArt recipe={recipe} height={150} iconSize={104} background={first ? colors.lime : colors.tile}>
          <View style={styles.tag}>
            <Tag text={`${recipe.minutes} min`} tone="ink" />
          </View>
        </RecipeArt>
      </PressScale>
      <View style={styles.foot}>
        {/* The words open the recipe as well. Screen readers already have it on the picture. */}
        <PressScale
          outerStyle={bento.flex}
          onPress={open}
          accessible={false}
          aria-hidden
          importantForAccessibility="no-hide-descendants"
        >
          <AppText variant="section">{recipe.title}</AppText>
          <AppText variant="caption" color="muted">
            {summary}
          </AppText>
        </PressScale>
        <Button
          label={cooked ? 'Updated' : 'I cooked this'}
          variant={cooked ? 'lime' : 'primary'}
          leftIcon="check"
          busy={busy}
          disabled={cooked}
          onPress={() => void run()}
        />
      </View>
      {lists ? (
        <View style={styles.lists}>
          <AppText variant="small">
            <AppText variant="small" style={styles.label}>
              You have:{' '}
            </AppText>
            {have.length ? have.join(', ') : 'nothing from your fridge'}
          </AppText>
          <AppText variant="small">
            <AppText variant="small" style={styles.label}>
              You need:{' '}
            </AppText>
            {need.length ? need.join(', ') : 'nothing, you have it all'}
          </AppText>
        </View>
      ) : null}
    </ListCard>
  );
}

const styles = StyleSheet.create({
  tag: { position: 'absolute', left: space.md, top: space.md },
  lists: { gap: space.xs, paddingHorizontal: space.lg, paddingBottom: space.lg, marginTop: -space.sm },
  label: { fontFamily: fonts.bodyBold },
  foot: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg },
});
