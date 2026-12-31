// The bottom of the main tabs (owner requests 2026-12-10). The Home / Fridge / Recipes / List bar is gone: other pages
// show only the + button, and each has a back arrow to Home in its header. On Home, Scan and Shopping list sit beside
// +; they show even while the fridge is shut, + only once it is open. The + menu (quick-actions.tsx) offers Update
// stock, Add item, Cook and Fridge Mode; on Home also Fridge (shuts the door again, ready to open), Food Rescued (the
// savings screen) and Explore the app (the tour).
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { filterInventory, rankRecipes } from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { dockHeight, space } from '@fresh/ui';
import { QuickActions, type QuickAction } from '@/components/quick-actions';
import { replayFridgeDoor, useFridgeDoorOpen } from '@/features/home/door-state';
import { HomeButtons } from '@/features/home/home-actions';
import { useRecipes } from '@/features/recipes/recipes';
import { useStock } from '@/features/stock/stock';
import { localToday } from '@/lib/dates';

export function TabBar({ state }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const s = useStock();
  const r = useRecipes();
  const home = state.routes[state.index]?.name === 'index';
  const doorOpen = useFridgeDoorOpen();
  const showPlus = !home || doorOpen;
  const bottom = Math.max(insets.bottom, space.md);

  const actions = (): QuickAction[] => {
    const today = localToday();
    const soon = appConfig.stock.expirySoonDays;
    // Update stock opens on what needs attention first; Cook on the best recipe already loaded.
    const first = filterInventory(s.items, 'expiring', today, soon)[0] ?? s.items[0];
    const best = rankRecipes(r.recipes, s.items, today, soon)[0]?.recipe.id;
    return [
      ...(home
        ? [
            { label: 'Fridge', icon: 'fridge' as const, go: replayFridgeDoor },
            { label: 'Food Rescued', icon: 'trend' as const, go: () => router.navigate('/savings') },
            { label: 'Explore the app', icon: 'sparkle' as const, go: () => router.push('/tour') },
          ]
        : []),
      {
        label: 'Update stock',
        icon: 'edit',
        go: () =>
          first ? router.push({ pathname: '/stock/[itemId]', params: { itemId: first.id } }) : router.push('/add-item'),
      },
      { label: 'Add item', icon: 'plus', go: () => router.push('/add-item') },
      {
        label: 'Cook',
        icon: 'recipes',
        go: () => (best ? router.push({ pathname: '/recipe/[id]', params: { id: best } }) : router.navigate('/recipes')),
      },
      { label: 'Fridge Mode', icon: 'tablet', go: () => router.push('/fridge-screen') },
    ];
  };

  return (
    <>
      {home ? (
        <View style={[styles.wrap, { bottom }]} pointerEvents="box-none">
          <HomeButtons />
          {showPlus ? <View style={styles.plusSpace} /> : null}
        </View>
      ) : null}
      {showPlus ? <QuickActions actions={actions} bottom={bottom} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: space.xl,
    right: space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  // The + is drawn by QuickActions, above the dimmed page, so only its place is kept here.
  plusSpace: { width: dockHeight, height: dockHeight },
});
