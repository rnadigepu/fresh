// Floating dock from the Bento design: Home, Fridge, Recipes, List, plus a + button with quick actions
// (update stock, add item, cook, Fridge Mode). Savings opens from Home and keeps the dock.
// The List tab shows how many things are left to buy, and bumps once when something is added (owner request
// 2026-12-05). Tab switches themselves never animate. On Home the dock gives way to Scan and Shopping list, and the +
// menu also offers Fridge (closes the door and plays the opening again) and Food Rescued (the savings screen). On Home all of it waits until the fridge door has opened (owner requests
// 2026-12-10). The + menu no longer has Receipt scan (in Scan on Home) or Steps.
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { router, useIsFocused } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { filterInventory, rankRecipes } from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, dockShadow, fonts, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Icon, type IconName } from '@/components/icons';
import { replayFridgeDoor, useFridgeDoorOpen } from '@/features/home/door-state';
import { HomeButtons } from '@/features/home/home-actions';
import { useRecipes } from '@/features/recipes/recipes';
import { useStock } from '@/features/stock/stock';
import { localToday } from '@/lib/dates';
import { EASE_OUT, useReducedMotion } from '@/lib/motion';

const tabs: { route: string; label: string; icon: IconName }[] = [
  { route: 'index', label: 'Home', icon: 'home' },
  { route: 'fridge', label: 'Fridge', icon: 'fridge' },
  { route: 'recipes', label: 'Recipes', icon: 'recipes' },
  { route: 'shopping', label: 'List', icon: 'list' },
];

export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const activeName = state.routes[state.index]?.name;
  const doorOpen = useFridgeDoorOpen();
  const shown = activeName !== 'index' || doorOpen;
  const reduced = useReducedMotion();
  const fade = useSharedValue(shown ? 1 : 0);
  useEffect(() => {
    fade.set(withTiming(shown ? 1 : 0, { duration: reduced ? 0 : 220, easing: EASE_OUT }));
  }, [fade, shown, reduced]);
  const fadeStyle = useAnimatedStyle(() => ({
    opacity: fade.get(),
    transform: [{ translateY: (1 - fade.get()) * 12 }],
  }));
  const stock = useStock();
  const toBuy = stock.shopping.filter((x) => !x.doneAt).length;
  const bump = useBump(toBuy, stock.loading, useIsFocused());

  return (
    <>
      <Animated.View
        style={[styles.wrap, { bottom: Math.max(insets.bottom, space.md) }, fadeStyle]}
        pointerEvents={shown ? 'box-none' : 'none'}
        accessibilityElementsHidden={!shown}
        importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      >
        {activeName === 'index' ? (
          <HomeButtons />
        ) : (
        <View style={styles.dock} accessibilityRole="tablist">
          {tabs.map((t) => {
            const route = state.routes.find((r) => r.name === t.route);
            const active = activeName === t.route;
            const color = active ? colors.ink : colors.muted;
            return (
              <Pressable
                key={t.route}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={t.route === 'shopping' && toBuy ? `${t.label}, ${toBuy} to buy` : t.label}
                onPress={() => route && navigateToTab(route.key)}
                style={[styles.item, active && styles.itemOn]}
              >
                {t.route === 'shopping' ? (
                  <Animated.View style={bump}>
                    <Icon name={t.icon} color={color} size={20} />
                    {toBuy ? (
                      <View style={styles.badge}>
                        <AppText style={styles.badgeText} maxFontSizeMultiplier={1.2}>
                          {toBuy > 9 ? '9+' : String(toBuy)}
                        </AppText>
                      </View>
                    ) : null}
                  </Animated.View>
                ) : (
                  <Icon name={t.icon} color={color} size={20} />
                )}
                <AppText
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.3}
                  style={[styles.label, { color, fontFamily: active ? fonts.bodyBold : fonts.bodyMedium }]}
                >
                  {t.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quick actions"
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen(true)}
          style={styles.fab}
        >
          <Icon name="plus" color={colors.onInk} size={26} />
        </Pressable>
      </Animated.View>
      {open ? (
        <QuickActions
          bottom={Math.max(insets.bottom, space.md)}
          home={activeName === 'index'}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

/**
 * Grows the List icon a little and back when the count goes up, but not on the first load. Items are often added
 * from a recipe screen that covers the dock, so the bump waits until the dock is on screen again. Reduce Motion: none.
 */
function useBump(count: number, loading: boolean, visible: boolean) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const last = useRef<number | null>(null);
  const pending = useRef(false);
  useEffect(() => {
    if (loading) return;
    if (last.current !== null && count > last.current) pending.current = true;
    last.current = count;
    if (!pending.current || !visible) return;
    pending.current = false;
    if (reduced) return;
    // A short wait lets the screen that covered the dock finish closing first.
    scale.set(
      withDelay(
        200,
        withSequence(
          withTiming(1.25, { duration: 140, easing: EASE_OUT }),
          withTiming(1, { duration: 220, easing: EASE_OUT }),
        ),
      ),
    );
  }, [count, loading, visible, reduced, scale]);
  return useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
}

function QuickActions({ bottom, home, onClose }: { bottom: number; home: boolean; onClose: () => void }) {
  const s = useStock();
  const r = useRecipes();
  const today = localToday();
  const soon = appConfig.stock.expirySoonDays;
  // Update stock opens on what needs attention first; Cook on the best recipe already loaded.
  const first = filterInventory(s.items, 'expiring', today, soon)[0] ?? s.items[0];
  const best = rankRecipes(r.recipes, s.items, today, soon)[0]?.recipe.id;

  const actions: { label: string; icon: IconName; go: () => void }[] = [
    ...(home
      ? [
          { label: 'Fridge', icon: 'fridge' as const, go: replayFridgeDoor },
          { label: 'Food Rescued', icon: 'trend' as const, go: () => router.navigate('/savings') },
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

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close quick actions" />
      <View style={[styles.menu, { bottom }]} pointerEvents="box-none">
        {actions.map((a) => (
          <Pressable
            key={a.label}
            accessibilityRole="button"
            onPress={() => {
              onClose();
              a.go();
            }}
            style={({ pressed }) => [styles.action, pressed && { opacity: 0.8 }]}
          >
            <AppText style={styles.actionText}>{a.label}</AppText>
            <View style={styles.actionIcon}>
              <Icon name={a.icon} color={colors.lime} size={18} />
            </View>
          </Pressable>
        ))}
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={styles.fab}>
          <Icon name="close" color={colors.onInk} size={24} />
        </Pressable>
      </View>
    </Modal>
  );
}

const FAB = 58;
const shadow = { boxShadow: dockShadow };
const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: space.xl,
    right: space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  dock: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 6,
    ...shadow,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minHeight: 48,
    borderRadius: radii.pill,
  },
  itemOn: { backgroundColor: colors.tile },
  label: { fontSize: 11, lineHeight: 14 },
  badge: {
    position: 'absolute',
    top: -6,
    right: -10,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: 8,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: colors.lime, fontFamily: fonts.bodyBold, fontSize: 10, lineHeight: 12 },
  fab: {
    width: FAB,
    height: FAB,
    borderRadius: FAB / 2,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.ink, opacity: 0.45 },
  menu: { position: 'absolute', right: space.xl, alignItems: 'flex-end', gap: space.sm },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingLeft: space.xl,
    paddingRight: 6,
    minHeight: 48,
  },
  actionText: { fontFamily: fonts.bodyBold, fontSize: 14 },
  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
