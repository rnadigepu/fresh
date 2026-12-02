// Savings and waste (design 14). Money is an estimate: receipt prices where known, otherwise typical
// Australian prices estimated by the server (owner decision 2026-12-02). Items without a price count in amounts.
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { amountsText, daysUntil, filterInventory, monthSavings, weeklyWaste } from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { useSavingsData } from '@/features/savings/savings';
import { useStock } from '@/features/stock/stock';
import { localToday, fromLocalDate } from '@/lib/dates';

const money = new Intl.NumberFormat(appConfig.money.locale, { style: 'currency', currency: appConfig.money.currency });
const formatMoney = (cents: number) => money.format(cents / 100);

export default function Savings() {
  const d = useSavingsData();
  const s = useStock();
  const [refreshing, setRefreshing] = useState(false);
  const today = localToday();

  const month = useMemo(() => monthSavings(d.entries, d.items, today), [d.entries, d.items, today]);
  const waste = useMemo(() => weeklyWaste(d.entries, d.items, today), [d.entries, d.items, today]);
  const soon = useMemo(
    () => filterInventory(s.items, 'expiring', today, appConfig.stock.expirySoonDays)[0],
    [s.items, today],
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([d.reload(), s.refresh()]);
    setRefreshing(false);
  };

  const monthName = fromLocalDate(today).toLocaleDateString(appConfig.money.locale, { month: 'long' });
  const savedAmounts = amountsText(month.saved.amounts);
  const nothingYet = !savedAmounts;
  const maxWaste = Math.max(...waste.weeks.map((w) => w.cents), 1);
  const avgEarlier = waste.weeks.slice(0, -1).reduce((a, w) => a + w.cents, 0) / Math.max(waste.weeks.length - 1, 1);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.basil} />}
      >
        <View>
          <AppText color="muted">{monthName} so far</AppText>
          <AppText variant="display" style={styles.title}>
            Food you saved
          </AppText>
        </View>

        <View style={styles.hero}>
          <View aria-hidden style={styles.heroCircle} />
          {nothingYet ? (
            <>
              <AppText style={styles.heroLabel}>Nothing counted yet</AppText>
              <AppText style={styles.heroSub}>
                Mark food as used up, or cook a recipe, and what you saved shows up here.
              </AppText>
            </>
          ) : (
            <>
              <AppText style={styles.heroLabel}>Money kept out of the bin</AppText>
              <AppText style={styles.heroBig} accessibilityLabel={`About ${formatMoney(month.saved.cents)}`}>
                {month.saved.cents > 0 ? `~${formatMoney(month.saved.cents)}` : savedAmounts}
              </AppText>
              <AppText style={styles.heroSub}>
                {month.saved.cents > 0
                  ? `${savedAmounts} of food used instead of thrown away`
                  : 'of food used instead of thrown away'}
              </AppText>
            </>
          )}
        </View>

        <View style={styles.card}>
          <View style={styles.row}>
            <AppText variant="title" style={styles.flex}>
              Weekly waste
            </AppText>
            {waste.changePercent !== null ? (
              <AppText style={[styles.change, { color: waste.changePercent <= 0 ? colors.basil : colors.tomato }]}>
                {waste.changePercent <= 0 ? `Down ${-waste.changePercent}%` : `Up ${waste.changePercent}%`}
              </AppText>
            ) : null}
          </View>
          {waste.weeks.every((w) => w.cents === 0) ? (
            <AppText color="muted">No food thrown away in the last 4 weeks{d.loading ? '' : '. Nice work.'}</AppText>
          ) : null}
          <View style={styles.bars} accessibilityRole="summary">
            {waste.weeks.map((w, i) => {
              const last = i === waste.weeks.length - 1;
              const bg = last ? colors.basil : w.cents > avgEarlier ? colors.carrot : colors.leaf;
              return (
                <View
                  key={w.from}
                  style={styles.barCol}
                  accessible
                  accessibilityLabel={`Week ${i + 1}: ${w.cents ? `about ${formatMoney(w.cents)} wasted` : 'nothing wasted'}`}
                >
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.bar,
                        { backgroundColor: bg, height: `${Math.max((w.cents / maxWaste) * 100, 8)}%` },
                      ]}
                    />
                  </View>
                  <AppText color={last ? 'basil' : 'muted'} style={last && styles.bold}>
                    W{i + 1}
                  </AppText>
                </View>
              );
            })}
          </View>
          {month.wasted.cents > 0 ? (
            <AppText variant="caption" color="muted">
              Thrown away this month: about {formatMoney(month.wasted.cents)} ({amountsText(month.wasted.amounts)}).
            </AppText>
          ) : null}
        </View>

        {soon ? (
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Opens recipe ideas"
            onPress={() => router.navigate('/recipes')}
            style={styles.soon}
          >
            <View style={styles.flex}>
              <AppText variant="title" color="tomato">
                Use soon: {soon.name.toLowerCase()}, {dayText(daysUntil(soon.expiryDate, today))}
              </AppText>
              <AppText>Find a recipe that uses it up</AppText>
            </View>
            <AppText color="tomato" style={styles.bold}>
              Cook
            </AppText>
          </Pressable>
        ) : null}

        <Button label="Open shopping list" onPress={() => router.push('/shopping')} />
        <Button label="How it works" variant="text" onPress={() => router.push('/tour')} />

        {d.error ? <AppText color="tomato">{d.error}</AppText> : null}
        <AppText variant="caption" color="muted">
          Money figures are estimates: receipt prices where we have them, otherwise typical {appConfig.money.country}{' '}
          supermarket prices.
          {month.saved.unpriced + month.wasted.unpriced > 0
            ? ' Some items have no price yet and count in amounts only.'
            : ''}
        </AppText>
      </ScrollView>
    </SafeAreaView>
  );
}

function dayText(days: number | null): string {
  if (days === null) return 'soon';
  if (days < 0) return 'past its date';
  if (days === 0) return 'today';
  return days === 1 ? '1 day' : `${days} days`;
}

const BAR_HEIGHT = 120;
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  content: { padding: space.xl, gap: space.lg, paddingBottom: space.xxl },
  title: { fontSize: 34, lineHeight: 40 },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  bold: { fontWeight: '700' },
  hero: {
    backgroundColor: colors.basil,
    borderRadius: radii.lg + 8,
    padding: space.xl,
    gap: space.xs,
    overflow: 'hidden',
  },
  heroCircle: {
    position: 'absolute',
    right: -50,
    top: -50,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: colors.leaf,
    opacity: 0.25,
  },
  heroLabel: { color: colors.cream, fontSize: 17 },
  heroBig: { color: colors.cream, fontSize: 52, lineHeight: 60, fontWeight: '700' },
  heroSub: { color: colors.cream },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.lg + 8,
    padding: space.xl,
    gap: space.lg,
  },
  change: { fontWeight: '700' },
  bars: { flexDirection: 'row', gap: space.md, alignItems: 'flex-end' },
  barCol: { flex: 1, alignItems: 'center', gap: space.sm },
  barTrack: { height: BAR_HEIGHT, width: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderRadius: radii.md },
  soon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.alertTint,
    borderRadius: radii.lg + 8,
    padding: space.xl,
  },
});
