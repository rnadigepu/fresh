// Recipes (Bento design): a search box for any dish, then the household's cuisines as a row, then expiring-first
// ideas (owner decisions 2026-12-03). Every recipe shown has passed filterRecipes twice: on the server and in RecipesProvider with the
// household's current answers. No calories: there is no nutrition source.
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { CUISINES, householdCuisines, MAX_RECIPE_SEARCH, POPULAR_CUISINES, rankRecipes } from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, space } from '@fresh/ui';
import { AppHeader } from '@/components/app-header';
import { AppText } from '@/components/app-text';
import { bento, Card, RoundButton } from '@/components/bento';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { TextField } from '@/components/text-field';
import { useHousehold } from '@/features/household/household';
import { RecipeCard } from '@/features/recipes/recipe-card';
import { useRecipes } from '@/features/recipes/recipes';
import { useStock } from '@/features/stock/stock';
import { localToday } from '@/lib/dates';

export default function Recipes() {
  const h = useHousehold();
  const r = useRecipes();
  const s = useStock();
  const [more, setMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');
  const today = localToday();
  const { status, load, safetyComplete } = r;

  // Opening the tab loads ideas for any cuisine; the server answers from its cache when nothing changed.
  useEffect(() => {
    if (status === 'idle' && safetyComplete) void load(null);
  }, [status, load, safetyComplete]);

  // A search shows the dish as normally made, with its warning (decision 0015); otherwise only safe suggestions.
  const shownRecipes = useMemo(() => (r.search ? r.searched.map((x) => x.recipe) : r.recipes), [r.search, r.searched, r.recipes]);
  const ranked = useMemo(
    () => rankRecipes(shownRecipes, s.items, today, appConfig.stock.expirySoonDays),
    [shownRecipes, s.items, today],
  );
  const favourites = householdCuisines(h.people);
  const main = favourites.length ? favourites : [...POPULAR_CUISINES];
  const shown = more ? [...main, ...CUISINES.filter((c) => !main.includes(c))] : main;
  const current = r.cuisine ?? null;
  const searching = r.search;
  const search = () => {
    if (query.trim()) void r.searchFor(query);
  };
  const pickCuisine = (c: string | null) => {
    setQuery('');
    void load(c);
  };
  const again = () => (searching ? r.searchFor(searching, true) : load(current, true));

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([searching ? r.searchFor(searching) : load(current), s.refresh()]);
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={bento.screen} edges={['top']}>
      <AppHeader />
      <ScrollView
        contentContainerStyle={bento.tabContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.ink} />}
      >
        {!safetyComplete || status === 'safety_incomplete' ? (
          <Card>
            <AppText variant="section">Allergy answers needed first</AppText>
            <AppText variant="small" color="muted">
              Someone in your household has not answered the allergy and foods-to-avoid questions yet. Recipes stay
              hidden until everyone has.
            </AppText>
            <Button label="Answer now" onPress={() => router.push('/edit-safety')} />
          </Card>
        ) : (
          <>
            <View style={styles.search}>
              <View style={bento.flex}>
                <TextField
                  placeholder="Search your own recipe"
                  accessibilityLabel="Search your own recipe"
                  value={query}
                  onChangeText={setQuery}
                  maxLength={MAX_RECIPE_SEARCH}
                  returnKeyType="search"
                  autoCorrect={false}
                  onSubmitEditing={search}
                />
              </View>
              <RoundButton icon="search" label="Search" tone="ink" size={52} onPress={search} />
            </View>
            {searching ? (
              <Button
                label="Recipes with fridge items"
                variant="secondary"
                leftIcon="fridge"
                accessibilityHint="Clears the search and shows ideas from your fridge in your household's top cuisine"
                onPress={() => pickCuisine(favourites[0] ?? null)}
              />
            ) : null}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.bleed}
              contentContainerStyle={styles.cuisines}
            >
              <Chip label="Any cuisine" selected={!searching && current === null} onPress={() => pickCuisine(null)} />
              {shown.map((c) => (
                <Chip key={c} label={c} selected={!searching && current === c} onPress={() => pickCuisine(c)} />
              ))}
              {!more ? <Chip label="More" selected={false} onPress={() => setMore(true)} /> : null}
              <Chip label="Edit" selected={false} onPress={() => router.push('/edit-tastes')} />
            </ScrollView>

            {status === 'empty_fridge' ? (
              <Card>
                <AppText variant="section">Your fridge is empty</AppText>
                <AppText variant="small" color="muted">
                  Scan your fridge or add a few items, and recipe ideas appear here.
                </AppText>
                <Button label="Scan fridge" leftIcon="camera" onPress={() => router.push('/scan')} />
              </Card>
            ) : null}
            {status === 'loading' && ranked.length === 0 ? (
              <View style={styles.loading}>
                <ActivityIndicator color={colors.ink} size="large" />
                <AppText variant="small" color="muted">
                  {searching ? `Finding the recipe for ${searching}…` : 'Finding recipes for your fridge…'}
                </AppText>
              </View>
            ) : null}
            {searching && status === 'ready' && ranked.length > 0 && !r.searchMatched ? (
              <AppText variant="small" color="muted">
                {`We could not find “${searching}”. This is the closest dish.`}
              </AppText>
            ) : null}
            {r.mock ? (
              <Card style={styles.mock}>
                <AppText variant="title">Sample recipes</AppText>
                <AppText variant="small">
                  AI recipe ideas are not connected yet, so these are examples, not made from your fridge.
                </AppText>
              </Card>
            ) : null}
            {r.error ? (
              <AppText variant="small" color="danger">
                {r.error}
              </AppText>
            ) : null}

            {ranked.map((x, i) => (
              <RecipeCard
                key={x.recipe.id}
                ranked={x}
                first={i === 0}
                lists={!!searching}
                warning={searching ? r.find(x.recipe.id)?.warning : null}
              />
            ))}
            {status === 'ready' && ranked.length === 0 ? (
              <AppText variant="small" color="muted">
                No recipe ideas right now.
              </AppText>
            ) : null}
            {status === 'ready' || status === 'error' ? (
              <Button
                label="Show different ideas"
                variant="secondary"
                leftIcon="retry"
                onPress={() => void again()}
              />
            ) : null}
            <AppText variant="caption" color="muted">
              {searching
                ? 'A searched recipe is shown as it is normally made, with a warning if it is not safe for everyone. Always check labels for allergens. Savings are estimates.'
                : 'Checked against everyone’s allergies, foods to avoid and diets. Always check labels for allergens. Savings are estimates.'}
            </AppText>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  bleed: { marginHorizontal: -space.xl },
  cuisines: { gap: space.sm, paddingHorizontal: space.xl },
  loading: { alignItems: 'center', gap: space.lg, paddingVertical: space.xxl },
  mock: { backgroundColor: colors.amberTint, borderColor: colors.amberTint },
});
