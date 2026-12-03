// Recipes (Bento design): expiring-first ideas, with the household's cuisines as a row on top (owner decision
// 2026-12-03). Every recipe shown has passed filterRecipes twice: on the server and in RecipesProvider with the
// household's current answers. No calories: there is no nutrition source.
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { CUISINES, householdCuisines, POPULAR_CUISINES, rankRecipes } from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, space } from '@fresh/ui';
import { AppHeader } from '@/components/app-header';
import { AppText } from '@/components/app-text';
import { bento, Card, Tag } from '@/components/bento';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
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
  const today = localToday();
  const { status, load, safetyComplete } = r;

  // Opening the tab loads ideas for any cuisine; the server answers from its cache when nothing changed.
  useEffect(() => {
    if (status === 'idle' && safetyComplete) void load(null);
  }, [status, load, safetyComplete]);

  const ranked = useMemo(
    () => rankRecipes(r.recipes, s.items, today, appConfig.stock.expirySoonDays),
    [r.recipes, s.items, today],
  );
  const favourites = householdCuisines(h.people);
  const main = favourites.length ? favourites : [...POPULAR_CUISINES];
  const shown = more ? [...main, ...CUISINES.filter((c) => !main.includes(c))] : main;
  const current = r.cuisine ?? null;
  const hasAllergies = h.people.some((p) => p.allergies.length > 0);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([load(current), s.refresh()]);
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={bento.screen} edges={['top']}>
      <AppHeader />
      <ScrollView
        contentContainerStyle={bento.tabContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.ink} />}
      >
        <View style={bento.between}>
          <AppText variant="heading" style={bento.flex}>
            Expiring-first recipes
          </AppText>
          {hasAllergies ? <Tag text="Allergy-checked" tone="lime" icon="shield" pill /> : null}
        </View>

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
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.bleed}
              contentContainerStyle={styles.cuisines}
            >
              <Chip label="Any cuisine" selected={current === null} onPress={() => void load(null)} />
              {shown.map((c) => (
                <Chip key={c} label={c} selected={current === c} onPress={() => void load(c)} />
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
                  Finding recipes for your fridge…
                </AppText>
              </View>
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
              <RecipeCard key={x.recipe.id} ranked={x} first={i === 0} />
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
                onPress={() => void load(current, true)}
              />
            ) : null}
            <AppText variant="caption" color="muted">
              Checked against everyone’s allergies, foods to avoid and diets. Always check labels for allergens. Savings
              are estimates.
            </AppText>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bleed: { marginHorizontal: -space.xl },
  cuisines: { gap: space.sm, paddingHorizontal: space.xl },
  loading: { alignItems: 'center', gap: space.lg, paddingVertical: space.xxl },
  mock: { backgroundColor: colors.amberTint, borderColor: colors.amberTint },
});
