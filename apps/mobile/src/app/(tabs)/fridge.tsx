// Fridge stock (Bento design): category buttons, what expires soon, then everything else. Each row shows the amount
// with its expiry date right next to it (owner request 2026-12-03). Tapping a row updates that item.
import { useMemo, useRef, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { daysUntil, eatToday, inventoryCounts, shortNames } from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, radii, space } from '@fresh/ui';
import { AppHeader } from '@/components/app-header';
import { AppText } from '@/components/app-text';
import { BaoClip } from '@/components/bao-clip';
import { bento, Card, ListCard, rowStyle } from '@/components/bento';
import { Button } from '@/components/button';
import { Chip, ChipRow } from '@/components/chip';
import { Icon } from '@/components/icons';
import { EmptyState, ListSkeleton, Rise } from '@/components/motion';
import { PressScale } from '@/components/press-scale';
import { closeSwipedRow, SwipeRow, type SwipeA11y } from '@/components/swipe-row';
import { useCelebrating } from '@/components/toast';
import { categories, categoryLabel, ExpiryTag, stockLine, Tile, type Category } from '@/features/stock/presentation';
import type { RemoveReason } from '@/features/stock/remove-prompt';
import { useStock, type Item } from '@/features/stock/stock';
import { toastWithUndo } from '@/features/stock/undo-toast';
import { localToday } from '@/lib/dates';

// No question first: Undo covers a slip (decision 0035). Bin is at the edge, so a full swipe bins.
const REMOVE = [
  { key: 'used_up', label: 'Used up', icon: 'utensils', background: 'lime', color: 'ink' },
  { key: 'thrown_away', label: 'Bin', icon: 'trash', background: 'danger', color: 'onInk' },
] as const;

export default function Fridge() {
  const s = useStock();
  // One category at a time; tapping it again shows everything.
  const [category, setCategory] = useState<Category | null>(null);
  const toggle = (c: Category) => setCategory((now) => (now === c ? null : c));

  const [refreshing, setRefreshing] = useState(false);
  const today = localToday();
  const soonDays = appConfig.stock.expirySoonDays;
  const counts = useMemo(() => inventoryCounts(s.items, today, soonDays), [s.items, today, soonDays]);
  const present = categories.filter((c) => s.items.some((i) => i.category === c));

  const shown = useMemo(() => s.items.filter((i) => category === null || i.category === category), [s.items, category]);
  const isSoon = (i: Item) => {
    const d = daysUntil(i.expiryDate, today);
    return i.balance > 0 && d !== null && d <= soonDays;
  };
  const days = (i: Item) => daysUntil(i.expiryDate, today) ?? Number.POSITIVE_INFINITY;
  const soon = shown.filter(isSoon).sort((a, b) => days(a) - days(b));
  const rest = shown.filter((i) => !isSoon(i)).sort((a, b) => days(a) - days(b) || a.name.localeCompare(b.name));

  const celebrating = useCelebrating();
  const lastDay = useMemo(() => eatToday(shown, today).map((i) => i.name), [shown, today]);

  const open = (i: Item) => router.push({ pathname: '/stock/[itemId]', params: { itemId: i.id } });
  // Resolves false if it could not be saved, so the row comes back.
  const remove = async (item: Item, reason: RemoveReason) => {
    try {
      const entryId = await s.removeItem(item.id, reason);
      const binned = reason === 'thrown_away';
      toastWithUndo(`${item.name} ${binned ? 'binned' : 'used up'}`, binned ? 'trash' : 'check', item.name, () =>
        s.undoTake(item.id, entryId),
      );
      return true;
    } catch (e) {
      Alert.alert('Could not remove', (e as Error).message);
      void s.refresh();
      return false;
    }
  };
  const row = (item: Item, i: number, edit: boolean) => (
    <Rise key={item.id} index={i} moves>
      <SwipeRow actions={REMOVE} onAction={(reason) => remove(item, reason)}>
        {(a11y) => rowBody(item, i, edit, a11y)}
      </SwipeRow>
    </Rise>
  );
  const rowBody = (item: Item, i: number, edit: boolean, a11y: SwipeA11y) => (
    <PressScale
      accessibilityRole="button"
      accessibilityHint="Opens Update stock for this item. Swipe left for Used up or Bin"
      {...a11y}
      onPress={() => open(item)}
      style={rowStyle(i)}
    >
      <Tile name={item.name} category={item.category} icon={item.icon} />
      <View style={bento.flex}>
        <AppText variant="title">{item.name}</AppText>
        <AppText variant="mono" color="muted">
          {stockLine(item)}
        </AppText>
      </View>
      {item.expiryDate ? <ExpiryTag item={item} today={today} /> : null}
      {edit ? (
        <View style={styles.edit}>
          <Icon name="edit" color={colors.ink} size={16} />
        </View>
      ) : null}
    </PressScale>
  );

  return (
    <SafeAreaView style={bento.screen} edges={['top']}>
      <AppHeader back />
      <ScrollView
        onScrollBeginDrag={closeSwipedRow}
        contentContainerStyle={bento.tabContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.ink}
            onRefresh={async () => {
              setRefreshing(true);
              await s.refresh();
              setRefreshing(false);
            }}
          />
        }
      >
        <View style={bento.between}>
          <AppText variant="heading">Fridge stock</AppText>
          <AppText variant="mono" color="muted">{`${counts.all} ${counts.all === 1 ? 'item' : 'items'}`}</AppText>
        </View>
        {present.length > 1 ? (
          <ChipRow>
            {present.map((c) => (
              <Chip key={c} label={categoryLabel[c]} selected={category === c} onPress={() => toggle(c)} />
            ))}
          </ChipRow>
        ) : null}

        {s.error ? (
          <AppText variant="small" color="danger">
            {s.error}
          </AppText>
        ) : null}

        {s.loading && s.items.length === 0 ? <ListSkeleton label="Loading your fridge" /> : null}
        {!s.loading && s.items.length === 0 ? (
          <EmptyState title="Your fridge is empty" text="Scan your fridge or a receipt, or add items by hand.">
            <Button label="Scan fridge" leftIcon="camera" onPress={() => router.push('/scan')} />
            <Button label="Add an item" variant="secondary" leftIcon="plus" onPress={() => router.push('/add-item')} />
          </EmptyState>
        ) : null}

        {lastDay.length ? (
          <Card style={styles.lastDay}>
            <BaoClip clip="surprised" width={72} hold={celebrating} />
            <View style={bento.flex}>
              <AppText variant="title">Eat today</AppText>
              <AppText variant="small" color="muted">
                {shortNames(lastDay)}
              </AppText>
            </View>
          </Card>
        ) : null}
        {soon.length ? (
          <>
            <AppText variant="mono" color="amber">
              Expiring soon
            </AppText>
            <ListCard>{soon.map((i, n) => row(i, n, true))}</ListCard>
          </>
        ) : null}
        {rest.length ? (
          <>
            <AppText variant="mono" color="muted">
              Fresh & stocked
            </AppText>
            <ListCard>{rest.map((i, n) => row(i, n, false))}</ListCard>
          </>
        ) : null}
        {s.items.length > 0 && shown.length === 0 ? (
          <AppText variant="small" color="muted">
            Nothing here right now.
          </AppText>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  lastDay: { flexDirection: 'row', alignItems: 'center', paddingVertical: space.sm },
  // Decorative: the whole row is the button.
  edit: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tile,
  },
});
