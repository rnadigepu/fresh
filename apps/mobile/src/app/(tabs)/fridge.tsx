// Fridge stock (Bento design): filters, what expires soon, then everything else. Tapping a row updates that item.
import { useMemo, useRef, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { daysUntil, filterInventory, inventoryCounts } from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, radii } from '@fresh/ui';
import { AppHeader } from '@/components/app-header';
import { AppText } from '@/components/app-text';
import { bento, Card, ListCard, rowStyle } from '@/components/bento';
import { Button } from '@/components/button';
import { Chip, ChipRow } from '@/components/chip';
import { Icon } from '@/components/icons';
import { SwipeRow, type SwipeA11y } from '@/components/swipe-row';
import {
  categories,
  categoryLabel,
  ExpiryTag,
  itemIsLow,
  itemMeta,
  Tile,
  type Category,
} from '@/features/stock/presentation';
import { askRemoveReason, type RemoveReason } from '@/features/stock/remove-prompt';
import { useStock, type Item } from '@/features/stock/stock';
import { localToday } from '@/lib/dates';

type Filter = 'all' | 'expiring' | 'low' | Category;

export default function Fridge() {
  const s = useStock();
  const params = useLocalSearchParams<{ filter?: string }>();
  // A choice made here wins over the one the bell opened the screen with.
  const [picked, setPicked] = useState<{ filter: Filter; from: string | undefined } | null>(null);
  const opened: Filter = params.filter === 'expiring' ? 'expiring' : 'all';
  const filter = picked && picked.from === params.filter ? picked.filter : opened;
  const setFilter = (f: Filter) => setPicked({ filter: f, from: params.filter });

  const [refreshing, setRefreshing] = useState(false);
  const today = localToday();
  const soonDays = appConfig.stock.expirySoonDays;
  const counts = useMemo(() => inventoryCounts(s.items, today, soonDays), [s.items, today, soonDays]);
  const present = categories.filter((c) => s.items.some((i) => i.category === c));

  const shown = useMemo(() => {
    const base = filter === 'expiring' || filter === 'low' ? filter : 'all';
    return filterInventory(s.items, base, today, soonDays)
      .map((i) => s.items.find((x) => x.id === i.id)!)
      .filter((i) => base !== 'all' || filter === 'all' || i.category === filter);
  }, [s.items, filter, today, soonDays]);
  const isSoon = (i: Item) => {
    const d = daysUntil(i.expiryDate, today);
    return i.balance > 0 && d !== null && d <= soonDays;
  };
  const days = (i: Item) => daysUntil(i.expiryDate, today) ?? Number.POSITIVE_INFINITY;
  const soon = shown.filter(isSoon).sort((a, b) => days(a) - days(b));
  const rest = shown.filter((i) => !isSoon(i)).sort((a, b) => days(a) - days(b) || a.name.localeCompare(b.name));

  const open = (i: Item) => router.push({ pathname: '/stock/[itemId]', params: { itemId: i.id } });
  // The answer to "used up or thrown away?" waits here between the question and the row closing.
  const reasons = useRef(new Map<string, RemoveReason>());
  const ask = async (item: Item) => {
    const r = await askRemoveReason(item.name);
    if (r) reasons.current.set(item.id, r);
    return r !== null;
  };
  const remove = async (item: Item) => {
    const r = reasons.current.get(item.id);
    reasons.current.delete(item.id);
    if (!r) return;
    try {
      await s.removeItem(item.id, r);
    } catch (e) {
      Alert.alert('Could not remove', (e as Error).message);
      void s.refresh();
    }
  };
  const row = (item: Item, i: number, edit: boolean) => (
    <SwipeRow key={item.id} confirm={() => ask(item)} onDelete={() => void remove(item)}>
      {(a11y) => rowBody(item, i, edit, a11y)}
    </SwipeRow>
  );
  const rowBody = (item: Item, i: number, edit: boolean, a11y: SwipeA11y) => (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Opens Update stock for this item. Swipe left to remove"
      {...a11y}
      onPress={() => open(item)}
      style={rowStyle(i)}
    >
      <Tile
        name={item.name}
        category={item.category}
        icon={item.icon}
        background={edit ? colors.amberTint : colors.tile}
      />
      <View style={bento.flex}>
        <AppText variant="title">{item.name}</AppText>
        <AppText variant="mono" color="muted">
          {itemIsLow(item) ? `${itemMeta(item)} · Low` : itemMeta(item)}
        </AppText>
      </View>
      <ExpiryTag item={item} today={today} />
      {edit ? (
        <View style={styles.edit}>
          <Icon name="edit" color={colors.ink} size={16} />
        </View>
      ) : null}
    </Pressable>
  );

  return (
    <SafeAreaView style={bento.screen} edges={['top']}>
      <AppHeader />
      <ScrollView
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
        <ChipRow>
          <Chip label={`All (${counts.all})`} selected={filter === 'all'} onPress={() => setFilter('all')} />
          <Chip
            label={`Expiring (${counts.expiring})`}
            selected={filter === 'expiring'}
            onPress={() => setFilter('expiring')}
          />
          {counts.low ? (
            <Chip label={`Low (${counts.low})`} selected={filter === 'low'} onPress={() => setFilter('low')} />
          ) : null}
          {present.map((c) => (
            <Chip key={c} label={categoryLabel[c]} selected={filter === c} onPress={() => setFilter(c)} />
          ))}
        </ChipRow>

        {s.error ? (
          <AppText variant="small" color="danger">
            {s.error}
          </AppText>
        ) : null}

        {!s.loading && s.items.length === 0 ? (
          <Card>
            <AppText variant="section">Your fridge is empty</AppText>
            <AppText variant="small" color="muted">
              Scan your fridge or a receipt, or add items by hand.
            </AppText>
            <Button label="Scan fridge" leftIcon="camera" onPress={() => router.push('/scan')} />
            <Button label="Add an item" variant="secondary" leftIcon="plus" onPress={() => router.push('/add-item')} />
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
