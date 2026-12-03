// A recipe idea card (Bento design), used on Home and Recipes. The design's photo and calories are left out: there
// is no source for either, so the recipe's food picture fills the space.
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { recipeIconFor, rescueValueCents, type RankedRecipe } from '@fresh/domain';
import { colors, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { bento, ListCard, Tag } from '@/components/bento';
import { Button } from '@/components/button';
import { useCook } from '@/features/recipes/use-cook';
import { formatMoney, IconTile } from '@/features/stock/presentation';
import { useStock } from '@/features/stock/stock';

/** "Uses Baby Spinach · Saves ~$3.50" */
export function useSummary(r: RankedRecipe): string {
  const { items } = useStock();
  const cents = rescueValueCents(r, new Map(items.map((i) => [i.id, i.unitPriceCents])));
  const uses = r.usesExpiring[0]?.name ?? (r.usesItems ? `${r.usesItems} of your items` : null);
  return [
    uses ? `Uses ${uses}` : 'Nothing from your fridge',
    cents > 0 ? `Saves ~${formatMoney(cents)}` : null,
    r.need > 0 ? `Need ${r.need} more` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

export function RecipeCard({ ranked, first = false }: { ranked: RankedRecipe; first?: boolean }) {
  const { recipe } = ranked;
  const { busy, cooked, run } = useCook(recipe);
  const summary = useSummary(ranked);
  return (
    <ListCard>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${recipe.title}, ${recipe.minutes} minutes. ${summary}`}
        onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } })}
      >
        <View style={[styles.art, { backgroundColor: first ? colors.lime : colors.tile }]}>
          <View style={styles.tag}>
            <Tag text={`${recipe.minutes} min`} tone="ink" />
          </View>
          <IconTile icon={recipeIconFor(recipe)} size={104} background={first ? colors.lime : colors.tile} />
        </View>
      </Pressable>
      <View style={styles.foot}>
        <View style={bento.flex}>
          <AppText variant="section">{recipe.title}</AppText>
          <AppText variant="caption" color="muted">
            {summary}
          </AppText>
        </View>
        <Button
          label={cooked ? 'Updated' : 'I cooked this'}
          variant={cooked ? 'lime' : 'primary'}
          leftIcon="check"
          busy={busy}
          disabled={cooked}
          onPress={() => void run()}
        />
      </View>
    </ListCard>
  );
}

const styles = StyleSheet.create({
  art: { height: 150, alignItems: 'center', justifyContent: 'center' },
  tag: { position: 'absolute', left: space.md, top: space.md },
  foot: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg },
});
