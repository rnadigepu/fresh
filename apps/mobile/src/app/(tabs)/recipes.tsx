// Recipe ideas (design 10). First the person picks a cuisine (owner request 2026-12-02): the household's
// favourites from sign-up first, then any cuisine or more. Every recipe shown has passed filterRecipes twice: on the server and in
// RecipesProvider with the household's current answers. Ranked by what expires soonest (WORKFLOWS.md).
// Calories are not shown yet (owner decision 2026-12-02: no nutrition data source for now).
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  applyRecipeFilters,
  bestMatchReason,
  CUISINES,
  householdCuisines,
  POPULAR_CUISINES,
  rankRecipes,
  recipeDiets,
  recipeIconFor,
  type RecipeFilter,
} from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Chip, ChipRow } from '@/components/chip';
import { useHousehold } from '@/features/household/household';
import { dietLabel } from '@/features/household/labels';
import { useRecipes } from '@/features/recipes/recipes';
import { HeroCard, NeedBadge } from '@/features/recipes/presentation';
import { IconTile } from '@/features/stock/presentation';
import { useStock } from '@/features/stock/stock';
import { localToday } from '@/lib/dates';

const FILTERS: { key: RecipeFilter; label: string }[] = [
  { key: 'quick', label: 'Under 20 min' },
  { key: 'use_it_up', label: 'Use it up' },
  { key: 'have_all', label: 'Have everything' },
];

export default function Recipes() {
  const r = useRecipes();
  const s = useStock();
  const [filters, setFilters] = useState<RecipeFilter[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const today = localToday();
  const { status, load } = r;
  const picking = r.cuisine === undefined;

  const ranked = useMemo(
    () => rankRecipes(r.recipes, s.items, today, appConfig.stock.expirySoonDays),
    [r.recipes, s.items, today],
  );
  const shown = applyRecipeFilters(ranked, filters);
  const [best, ...rest] = shown;
  const toggle = (f: RecipeFilter) => setFilters((xs) => (xs.includes(f) ? xs.filter((x) => x !== f) : [...xs, f]));
  const open = (id: string) => router.push({ pathname: '/recipe/[id]', params: { id } });

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([picking ? null : load(r.cuisine ?? null), s.refresh()]);
    setRefreshing(false);
  };

  const meta = (minutes: number, extra?: string) => [`${minutes} min`, extra].filter(Boolean).join(' · ');

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.basil} />}
      >
        <View>
          <AppText color="muted">Made from your fridge</AppText>
          <AppText variant="display" style={styles.title}>
            {picking ? 'What do you feel like?' : 'What to cook tonight'}
          </AppText>
        </View>

        {!r.safetyComplete || status === 'safety_incomplete' ? (
          <Notice
            title="Allergy answers needed first"
            text="Someone in your household has not answered the allergy and foods-to-avoid questions yet. Recipes stay hidden until everyone has, so nothing unsafe is suggested."
            action={<Button label="Answer now" variant="secondary" onPress={() => router.push('/edit-safety')} />}
          />
        ) : picking ? (
          <CuisinePicker onPick={(c) => void load(c)} />
        ) : status === 'empty_fridge' ? (
          <Notice
            title="Your fridge is empty"
            text="Scan your fridge or add a few items, and recipe ideas will appear here."
            action={<Button label="Scan my fridge" onPress={() => router.push('/scan')} />}
          />
        ) : status === 'loading' && r.recipes.length === 0 ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.basil} size="large" />
            <AppText color="muted">Finding recipes for your fridge…</AppText>
          </View>
        ) : (
          <>
            <View style={styles.cuisineBar}>
              <AppText variant="title" style={styles.flex}>
                {r.cuisine ?? 'Any cuisine'}
              </AppText>
              <Button label="Change cuisine" variant="text" onPress={r.chooseAgain} />
            </View>
            <ChipRow>
              {FILTERS.map((f) => (
                <Chip key={f.key} label={f.label} selected={filters.includes(f.key)} onPress={() => toggle(f.key)} />
              ))}
            </ChipRow>

            {r.mock ? (
              <View style={styles.mock}>
                <AppText variant="title">Sample recipes</AppText>
                <AppText>
                  AI recipe ideas are not connected yet, so these are examples, not made from your fridge.
                </AppText>
              </View>
            ) : null}

            {r.error ? <AppText color="tomato">{r.error}</AppText> : null}

            {best ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Best match: ${best.recipe.title}`}
                onPress={() => open(best.recipe.id)}
              >
                <HeroCard
                  pill={`Best match · ${bestMatchReason(best)}`}
                  title={best.recipe.title}
                  subtitle={meta(
                    best.recipe.minutes,
                    best.need === 0 ? 'you have everything' : `need ${best.need} more`,
                  )}
                />
              </Pressable>
            ) : status === 'ready' ? (
              <AppText color="muted">
                {filters.length ? 'No ideas match those filters. Try turning one off.' : 'No recipe ideas yet.'}
              </AppText>
            ) : null}

            {rest.map((x, i) => {
              const diet = recipeDiets(x.recipe)[0];
              return (
                <Pressable
                  key={x.recipe.id}
                  accessibilityRole="button"
                  onPress={() => open(x.recipe.id)}
                  style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
                >
                  <IconTile
                    icon={recipeIconFor(x.recipe)}
                    background={i % 2 ? colors.okTint : colors.warnTint}
                    size={56}
                  />
                  <View style={styles.flex}>
                    <AppText variant="title">{x.recipe.title}</AppText>
                    <AppText color="muted">
                      {meta(x.recipe.minutes, diet ? dietLabel[diet].toLowerCase() : undefined)}
                    </AppText>
                  </View>
                  <NeedBadge need={x.need} />
                </Pressable>
              );
            })}

            {status === 'ready' || status === 'error' ? (
              <Button label="Show different ideas" variant="text" onPress={() => void load(r.cuisine ?? null, true)} />
            ) : null}
            <AppText variant="caption" color="muted">
              Ideas are checked against everyone’s allergies, foods to avoid and diets. Always check labels for
              allergens.
            </AppText>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// Bright cards in the theme colours, with text colours that keep 4.5:1 contrast.
const CARD_COLORS = [
  { bg: colors.tomato, fg: colors.cream },
  { bg: colors.butter, fg: colors.ink },
  { bg: colors.basil, fg: colors.cream },
  { bg: colors.leaf, fg: colors.ink },
] as const;

/** Pick a cuisine: the household's favourites from sign-up first, then any cuisine, then the rest. */
function CuisinePicker({ onPick }: { onPick: (cuisine: string | null) => void }) {
  const h = useHousehold();
  const favourites = householdCuisines(h.people);
  const main = favourites.length ? favourites : [...POPULAR_CUISINES];
  const others = CUISINES.filter((c) => !main.includes(c));
  const [showMore, setShowMore] = useState(false);
  return (
    <>
      <AppText color="muted">
        {favourites.length
          ? 'Your household’s favourites. Pick one and we’ll suggest recipes from what’s in your fridge.'
          : 'Pick a cuisine and we’ll suggest recipes from what’s in your fridge.'}
      </AppText>
      <View style={styles.grid}>
        {main.map((c, i) => {
          const tone = CARD_COLORS[i % CARD_COLORS.length]!;
          return (
            <Pressable
              key={c}
              accessibilityRole="button"
              accessibilityLabel={`${c} recipes`}
              onPress={() => onPick(c)}
              style={({ pressed }) => [styles.cuisine, { backgroundColor: tone.bg }, pressed && { opacity: 0.85 }]}
            >
              <View aria-hidden style={[styles.dot, { backgroundColor: tone.fg }]} />
              <AppText variant="title" style={{ color: tone.fg }}>
                {c}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <Button label="Any cuisine, surprise me" variant="secondary" onPress={() => onPick(null)} />
      <Button label="Change my cuisines" variant="text" onPress={() => router.push('/edit-tastes')} />
      {showMore ? (
        <ChipRow>
          {others.map((c) => (
            <Chip key={c} label={c} selected={false} onPress={() => onPick(c)} />
          ))}
        </ChipRow>
      ) : others.length ? (
        <Button label="More cuisines" variant="text" onPress={() => setShowMore(true)} />
      ) : null}
    </>
  );
}

function Notice({ title, text, action }: { title: string; text: string; action: React.ReactNode }) {
  return (
    <View style={styles.notice}>
      <AppText variant="title">{title}</AppText>
      <AppText color="muted">{text}</AppText>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  content: { padding: space.xl, gap: space.lg, paddingBottom: space.xxl },
  title: { fontSize: 34, lineHeight: 40 },
  cuisineBar: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  cuisine: {
    width: '47%',
    flexGrow: 1,
    minHeight: 96,
    borderRadius: radii.lg + 4,
    padding: space.lg,
    justifyContent: 'space-between',
  },
  dot: { width: 14, height: 14, borderRadius: 7, opacity: 0.6 },
  flex: { flex: 1, gap: 2 },
  loading: { alignItems: 'center', gap: space.lg, paddingVertical: space.xxl },
  mock: { backgroundColor: colors.warnTint, borderRadius: radii.lg, padding: space.lg, gap: space.xs },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.lg + 8,
    padding: space.lg,
  },
  notice: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: space.lg,
    gap: space.md,
  },
});
