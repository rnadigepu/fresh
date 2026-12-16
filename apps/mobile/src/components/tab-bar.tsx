// The bottom of the main tabs (owner requests 2026-12-10). The Home / Fridge / Recipes / List bar is gone: other pages
// show only the + button, and each has a back arrow to Home in its header. On Home, Scan and Shopping list sit beside
// +; they show even while the fridge is shut, + only once it is open. The + menu offers Update stock, Add item, Cook
// and Fridge Mode; on Home also Fridge (shuts the door again, ready to open) and Food Rescued (the savings screen).
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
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
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quick actions"
            accessibilityState={{ expanded: open }}
            onPress={() => setOpen(true)}
            style={styles.fab}
          >
            <Icon name="plus" color={colors.onInk} size={26} />
          </Pressable>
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
