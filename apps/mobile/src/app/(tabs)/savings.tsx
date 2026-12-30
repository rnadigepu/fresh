// Savings & waste (Bento design). Every money figure is an estimate: receipt prices where known, otherwise typical
// prices (owner decision 2026-12-02). Items without a price count in amounts only. Opens from Home.
import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  amountsText,
  changeFromLastMonth,
  monthSavings,
  recentRescues,
  rescuedCount,
  savedBetween,
  weeklyRescued,
} from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, fonts, radii, space } from '@fresh/ui';
import { AppHeader } from '@/components/app-header';
import { AppText } from '@/components/app-text';
import { BaoClip } from '@/components/bao-clip';
import { bento, Card, ListCard, rowStyle, Tag } from '@/components/bento';
import { Button } from '@/components/button';
import { GrowBar, Rise } from '@/components/motion';
import { useSavingsData } from '@/features/savings/savings';
import { formatMoney } from '@/features/stock/presentation';
import { fromLocalDate, localToday } from '@/lib/dates';
import { useCountTo } from '@/lib/motion';

export default function Savings() {
  const d = useSavingsData();
  const [refreshing, setRefreshing] = useState(false);
  // Smaller on narrow phones, so the amount keeps its room.
  const baoSize = useWindowDimensions().width < 360 ? 64 : 96;
  const today = localToday();
  const monthStart = `${today.slice(0, 7)}-01`;

  const month = useMemo(() => monthSavings(d.entries, d.items, today), [d.entries, d.items, today]);
  const year = useMemo(
    () => savedBetween(d.entries, d.items, `${today.slice(0, 4)}-01-01`, today),
    [d.entries, d.items, today],
  );
  const weeks = useMemo(() => weeklyRescued(d.entries, d.items, today), [d.entries, d.items, today]);
  const change = useMemo(() => changeFromLastMonth(d.entries, d.items, today), [d.entries, d.items, today]);
  const recent = useMemo(() => recentRescues(d.entries, d.items), [d.entries, d.items]);
  const rescued = rescuedCount(d.entries, monthStart, today);
  const max = Math.max(...weeks, 1);
  const savedCents = Math.round(useCountTo(month.saved.cents));
  const now = fromLocalDate(today);
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).toLocaleDateString(appConfig.money.locale, {
    month: 'short',
  });
  const unpriced = month.saved.unpriced + month.wasted.unpriced;

  return (
    <SafeAreaView style={bento.screen} edges={['top']}>
      <AppHeader back />
      <ScrollView
        contentContainerStyle={bento.tabContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.ink}
            onRefresh={async () => {
              setRefreshing(true);
              await d.reload();
              setRefreshing(false);
            }}
          />
        }
      >
        <View style={bento.between}>
          <AppText variant="heading">Food Rescued</AppText>
          <AppText variant="mono" color="muted">
            {now.toLocaleDateString(appConfig.money.locale, { month: 'short', year: 'numeric' })}
          </AppText>
        </View>

        <View style={bento.inkTile}>
          <View style={bento.between}>
            <View style={bento.flex}>
              <AppText variant="mono" color="onInkMuted">
                Saved this month
              </AppText>
              <AppText
                style={styles.big}
                accessibilityLabel={month.saved.cents > 0 ? `About ${formatMoney(month.saved.cents)}` : 'Nothing yet'}
                color="onInk" numberOfLines={1} adjustsFontSizeToFit>
                {month.saved.cents > 0 ? `~${formatMoney(savedCents)}` : '—'}
              </AppText>
            </View>
            {/* Bao's outline is dark, so he needs a light patch on this dark tile. */}
            {rescued > 0 ? (
              <View style={styles.bao}>
                <BaoClip clip="celebrate" width={baoSize} />
              </View>
            ) : null}
          </View>
          <View style={bento.between}>
            <AppText variant="mono" color="lime">{`~${formatMoney(year.cents)} YTD`}</AppText>
            <AppText variant="mono" color="lime">{`${rescued} ${rescued === 1 ? 'item' : 'items'} rescued`}</AppText>
          </View>
        </View>

        <Card>
          <View style={bento.between}>
            <AppText variant="mono" color="muted">
              Weekly rescued value
            </AppText>
            {change !== null ? (
              <AppText variant="mono" color={change >= 0 ? 'success' : 'danger'}>
                {`${change >= 0 ? '+' : ''}${change}% vs ${lastMonth}`}
              </AppText>
            ) : null}
          </View>
          <View style={styles.bars}>
            {weeks.map((cents, i) => {
              const last = i === weeks.length - 1;
              return (
                <View
                  key={i}
                  style={styles.col}
                  accessible
                  accessibilityLabel={`Week ${i + 1}: ${cents ? `about ${formatMoney(cents)} rescued` : 'nothing rescued'}`}
                >
                  <View style={styles.track}>
                    <GrowBar
                      index={i}
                      share={Math.max(cents / max, 0.08)}
                      style={{ backgroundColor: last ? colors.ink : colors.bar }}
                    />
                  </View>
                  <AppText variant="mono" color={last ? 'ink' : 'muted'}>{`W${i + 1}`}</AppText>
                </View>
              );
            })}
          </View>
          {month.wasted.cents > 0 || amountsText(month.wasted.amounts) ? (
            <AppText variant="caption" color="muted">
              Thrown away this month: {amountsText(month.wasted.amounts)}
              {month.wasted.cents > 0 ? `, about ${formatMoney(month.wasted.cents)}` : ''}.
            </AppText>
          ) : null}
        </Card>

        <AppText variant="mono" color="muted">
          Recently rescued
        </AppText>
        {recent.length ? (
          <ListCard>
            {recent.map((r, i) => (
              <Rise key={`${r.itemId}-${r.date}-${i}`} index={i} style={rowStyle(i)}>
                <View style={bento.flex}>
                  <AppText variant="title">{d.items.find((x) => x.id === r.itemId)?.name ?? ''}</AppText>
                  <AppText variant="mono" color="muted">
                    {r.reason === 'cooked' ? 'Cooked' : 'Used up'}
                  </AppText>
                </View>
                {r.cents ? <Tag text={`+~${formatMoney(r.cents)}`} tone="lime" /> : null}
              </Rise>
            ))}
          </ListCard>
        ) : (
          <Card>
            <AppText variant="small" color="muted">
              Mark food as used up, or cook a recipe, and it shows up here.
            </AppText>
          </Card>
        )}

        <Button label="How it works" variant="text" onPress={() => router.push('/tour')} />
        {d.error ? (
          <AppText variant="small" color="danger">
            {d.error}
          </AppText>
        ) : null}
        <AppText variant="caption" color="muted">
          Money figures are estimates: receipt prices where we have them, otherwise typical {appConfig.money.country}{' '}
          supermarket prices.{unpriced > 0 ? ' Some items have no price yet and count in amounts only.' : ''}
        </AppText>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bao: { borderRadius: radii.pill, overflow: 'hidden', backgroundColor: colors.background },
  big: { fontFamily: fonts.heading, fontSize: 40, lineHeight: 48, marginVertical: space.sm },
  bars: { flexDirection: 'row', gap: space.md },
  col: { flex: 1, alignItems: 'center', gap: space.sm },
  track: { height: 80, width: '100%' },
});
