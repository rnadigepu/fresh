// Five-item bottom bar from DESIGN.md: Home, Fridge, Scan (raised gold button), Recipes, Savings.
// Scan is not a tab: it opens the full-screen scan flow on top of the current tab.
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { colors, fonts, fontSizes, minTouchTarget, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Icon, type IconName } from '@/components/icons';

const tabs: { route: string; label: string; icon: IconName }[] = [
  { route: 'index', label: 'Home', icon: 'home' },
  { route: 'fridge', label: 'Fridge', icon: 'fridge' },
  { route: 'recipes', label: 'Recipes', icon: 'recipes' },
  { route: 'savings', label: 'Savings', icon: 'savings' },
];

export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const activeName = state.routes[state.index]?.name;

  const tab = (t: (typeof tabs)[number]) => {
    const route = state.routes.find((r) => r.name === t.route);
    const active = activeName === t.route;
    const color = active ? colors.basil : colors.muted;
    return (
      <Pressable
        key={t.route}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        accessibilityLabel={t.label}
        onPress={() => route && navigateToTab(route.key)}
        style={styles.item}
      >
        <Icon name={t.icon} color={color} />
        <AppText style={[styles.label, { color, fontFamily: active ? fonts.bodyBold : fonts.bodyMedium }]}>
          {t.label}
        </AppText>
      </Pressable>
    );
  };

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, space.sm) }]} accessibilityRole="tablist">
      {tabs.slice(0, 2).map(tab)}
      <View style={styles.item}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Scan"
          accessibilityHint="Opens the camera to scan your fridge or a receipt"
          onPress={() => router.push('/scan')}
          style={styles.scan}
        >
          <Icon name="scan" color={colors.ink} size={28} />
        </Pressable>
        <AppText style={[styles.label, { color: colors.ink, fontFamily: fonts.bodyMedium }]}>Scan</AppText>
      </View>
      {tabs.slice(2).map(tab)}
    </View>
  );
}

const SCAN_SIZE = 60;

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    paddingTop: space.sm,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', minHeight: minTouchTarget, gap: 2 },
  label: { fontSize: fontSizes.caption - 1 },
  scan: {
    width: SCAN_SIZE,
    height: SCAN_SIZE,
    borderRadius: SCAN_SIZE / 2,
    backgroundColor: colors.butter,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -SCAN_SIZE / 2, // raised above the bar
    borderWidth: 4,
    borderColor: colors.cream,
  },
});
