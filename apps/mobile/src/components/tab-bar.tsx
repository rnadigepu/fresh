// The bottom of the main tabs (owner requests 2026-12-10). The Home / Fridge / Recipes / List bar is gone: other pages
// show only the + button, and each has a back arrow to Home in its header. On Home, Scan and Shopping list sit beside
// +; they show even while the fridge is shut, + only once it is open. The + menu offers Update stock, Add item, Cook
// and Fridge Mode; on Home also Fridge (shuts the door again, ready to open), Food Rescued (the savings screen) and
// Explore the app (the tour).
import { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { filterInventory, rankRecipes } from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, dockHeight, dockShadow, fonts, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Icon, type IconName } from '@/components/icons';
import { PressScale } from '@/components/press-scale';
import { replayFridgeDoor, useFridgeDoorOpen } from '@/features/home/door-state';
import { HomeButtons } from '@/features/home/home-actions';
import { useRecipes } from '@/features/recipes/recipes';
import { useStock } from '@/features/stock/stock';
import { localToday } from '@/lib/dates';
import { EASE_OUT, useReducedMotion } from '@/lib/motion';

export function TabBar({ state }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const activeName = state.routes[state.index]?.name;
  const doorOpen = useFridgeDoorOpen();
  const showPlus = activeName !== 'index' || doorOpen;

  return (
    <>
      <View style={[styles.wrap, { bottom: Math.max(insets.bottom, space.md) }]} pointerEvents="box-none">
        {activeName === 'index' ? <HomeButtons /> : <View style={styles.spacer} />}
        {showPlus ? (
          <Animated.View entering={FadeIn.duration(200)}>
            <PressScale
              accessibilityRole="button"
              accessibilityLabel="Quick actions"
              accessibilityState={{ expanded: open }}
              haptic
              onPress={() => setOpen(true)}
              style={styles.fab}
            >
              <Icon name="plus" color={colors.onInk} size={26} />
            </PressScale>
          </Animated.View>
        ) : null}
      </View>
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

  // The page dims, + turns into a cross, and the actions rise out of it one after another, nearest first. Closing
  // runs it all backwards, faster, and only then opens the chosen screen.
  const reduced = useReducedMotion();
  const shown = useSharedValue(0);
  const chosen = useRef<(() => void) | null>(null);
  const closing = useRef(false);
  useEffect(() => {
    shown.set(withTiming(1, { duration: OPEN_MS, easing: EASE_OUT, reduceMotion: ReduceMotion.Never }));
  }, [shown]);
  const gone = useCallback(() => {
    onClose();
    chosen.current?.();
  }, [onClose]);
  const close = (then?: () => void) => {
    if (closing.current) return;
    closing.current = true;
    chosen.current = then ?? null;
    shown.set(
      withTiming(0, { duration: CLOSE_MS, easing: EASE_OUT, reduceMotion: ReduceMotion.Never }, () => {
        scheduleOnRN(gone);
      }),
    );
  };
  const dim = useAnimatedStyle(() => ({ opacity: 0.45 * shown.get() }));
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${reduced ? 45 : 45 * shown.get()}deg` }] }));

  return (
    <Modal transparent animationType="none" onRequestClose={() => close()}>
      <Animated.View style={[styles.backdrop, dim]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => close()} accessibilityLabel="Close quick actions" />
      </Animated.View>
      <View style={[styles.menu, { bottom }]} pointerEvents="box-none">
        {actions.map((a, i) => (
          <MenuItem key={a.label} shown={shown} order={actions.length - 1 - i} of={actions.length} still={reduced}>
            <PressScale
              accessibilityRole="button"
              onPress={() => close(a.go)}
              style={styles.action}
              pressedStyle={styles.pressed}
            >
              <AppText style={styles.actionText}>{a.label}</AppText>
              <View style={styles.actionIcon}>
                <Icon name={a.icon} color={colors.lime} size={18} />
              </View>
            </PressScale>
          </MenuItem>
        ))}
        <PressScale accessibilityRole="button" accessibilityLabel="Close" onPress={() => close()} style={styles.fab}>
          <Animated.View style={turn}>
            <Icon name="plus" color={colors.onInk} size={26} />
          </Animated.View>
        </PressScale>
      </View>
    </Modal>
  );
}

/** One action. Each starts a little after the one below it, all driven by the menu's own progress. */
function MenuItem({
  shown,
  order,
  of,
  still,
  children,
}: {
  shown: SharedValue<number>;
  order: number;
  of: number;
  still: boolean;
  children: React.ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    const start = (order / of) * 0.5;
    const p = Math.min(1, Math.max(0, (shown.get() - start) / 0.5));
    return {
      opacity: p,
      transform: still ? [] : [{ translateY: (1 - p) * 18 }, { scale: 0.92 + 0.08 * p }],
    };
  });
  return <Animated.View style={style}>{children}</Animated.View>;
}

const OPEN_MS = 340;
const CLOSE_MS = 140;
const FAB = dockHeight;
const shadow = { boxShadow: dockShadow };
const styles = StyleSheet.create({
  spacer: { flex: 1 },
  wrap: {
    position: 'absolute',
    left: space.xl,
    right: space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  fab: {
    width: FAB,
    height: FAB,
    borderRadius: FAB / 2,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.ink },
  pressed: { opacity: 0.8 },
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
