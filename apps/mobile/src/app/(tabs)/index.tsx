// Home (design 17), first real version. Calorie ring and macros wait for a nutrition data source (owner
// decision); "Saved this month" arrives with savings in Milestone 5.
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, router } from 'expo-router';
import { daysUntil, filterInventory } from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, fonts, minTouchTarget, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { useHousehold } from '@/features/household/household';
import { useStock } from '@/features/stock/stock';
import { itemIsLow, quantityText } from '@/features/stock/presentation';
import { screens } from '@/features/dev/screen-index';
import { localToday } from '@/lib/dates';

function greeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function Home() {
  const h = useHousehold();
  const s = useStock();
  const today = localToday();
  const now = new Date();

  const useSoon = useMemo(() => {
    const ids = filterInventory(s.items, 'expiring', today, appConfig.stock.expirySoonDays).map((i) => i.id);
    return ids.map((id) => s.items.find((i) => i.id === id)!).slice(0, 6);
  }, [s.items, today]);
  const lowCount = s.items.filter(itemIsLow).length;
  const openShopping = s.shopping.filter((x) => !x.doneAt).length;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.flex}>
            <AppText color="muted">
              {now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
            </AppText>
            <AppText variant="display" style={styles.title}>
              {greeting(now.getHours())}
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Settings"
            onPress={() => router.push('/settings')}
            style={styles.avatar}
          >
            <AppText style={styles.initial}>{(h.me?.displayName || '?').charAt(0).toUpperCase()}</AppText>
          </Pressable>
        </View>

        <View style={styles.sectionHead}>
          <AppText variant="title" style={styles.flex}>
            Use before it spoils
          </AppText>
          <Link href="/recipes" asChild>
            <Pressable accessibilityRole="link" style={styles.link}>
              <AppText color="basil" style={styles.bold}>
                See recipes
              </AppText>
            </Pressable>
          </Link>
        </View>
        {useSoon.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cards}>
            {useSoon.map((item) => {
              const d = daysUntil(item.expiryDate, today) ?? 0;
              const urgent = d <= 1;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: '/stock/[itemId]', params: { itemId: item.id } })}
                  style={[styles.soon, { backgroundColor: urgent ? colors.alertTint : colors.warnTint }]}
                >
                  <AppText color={urgent ? 'tomato' : 'ink'} style={styles.bold}>
                    {d < 0 ? 'Expired' : d === 0 ? 'Today' : `${d} ${d === 1 ? 'day' : 'days'} left`}
                  </AppText>
                  <AppText variant="title" numberOfLines={1}>
                    {item.name}
                  </AppText>
                  <AppText color="muted">{quantityText(item.balance, item.dimension, item.displayUnit)}</AppText>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : (
          <View style={styles.card}>
            <AppText color="muted">
              {s.items.length === 0
                ? 'Add what is in your fridge to see what to use first.'
                : 'Nothing is close to its date. Nice.'}
            </AppText>
          </View>
        )}

        <View style={styles.row}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/shopping')}
            style={[styles.tile, styles.green]}
          >
            <AppText style={styles.greenLabel}>Shopping list</AppText>
            <AppText style={styles.greenBig}>{openShopping}</AppText>
            <AppText style={styles.greenLabel}>{lowCount ? `${lowCount} running low` : 'to buy'}</AppText>
          </Pressable>
          <View style={[styles.tile, styles.card]}>
            <AppText color="muted">Your loop</AppText>
            <View style={styles.loop}>
              {['Shop', 'Track', 'Cook', 'Save'].map((step, i) => (
                <View key={step} style={[styles.seg, { backgroundColor: i < 2 ? colors.basil : colors.border }]} />
              ))}
            </View>
            <AppText style={styles.bold}>Next: {lowCount || openShopping ? 'shop' : 'cook'}</AppText>
          </View>
        </View>

        {__DEV__ ? (
          <View style={styles.dev}>
            <AppText variant="caption" color="muted">
              Screens still to build (dev only)
            </AppText>
            {screens
              .filter((x) => x.milestone > 2)
              .map((x) => (
                <Link key={x.n} href={x.href} asChild>
                  <Pressable accessibilityRole="link" style={styles.devRow}>
                    <AppText color="muted">
                      {String(x.n).padStart(2, '0')} {x.title}
                    </AppText>
                  </Pressable>
                </Link>
              ))}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const AV = 56;
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  content: { padding: space.xl, gap: space.lg, paddingBottom: space.xxl },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
  title: { fontSize: 34, lineHeight: 40 },
  avatar: {
    width: AV,
    height: AV,
    borderRadius: AV / 2,
    backgroundColor: colors.basil,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: { color: colors.cream, fontFamily: fonts.bodyBold, fontSize: 22 },
  sectionHead: { flexDirection: 'row', alignItems: 'center' },
  link: { minHeight: minTouchTarget, justifyContent: 'center' },
  bold: { fontWeight: '700' },
  cards: { gap: space.md, paddingRight: space.xl },
  soon: { width: 160, borderRadius: radii.lg, padding: space.lg, gap: space.xs },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: space.lg,
  },
  row: { flexDirection: 'row', gap: space.md },
  tile: { flex: 1, borderRadius: radii.lg, padding: space.lg, gap: space.sm, minHeight: 130 },
  green: { backgroundColor: colors.basil },
  greenLabel: { color: colors.cream },
  greenBig: { color: colors.cream, fontFamily: fonts.headingBold, fontSize: 36 },
  loop: { flexDirection: 'row', gap: space.xs },
  seg: { flex: 1, height: 6, borderRadius: 3 },
  dev: { gap: space.xs, marginTop: space.xl },
  devRow: { minHeight: minTouchTarget, justifyContent: 'center' },
});
