// Fridge (design 08). Tapping a row opens Update stock on THAT item (fixes the prototype, which always opened Milk).
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { filterInventory, inventoryCounts, type InventoryFilter } from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, minTouchTarget, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Chip, ChipRow } from '@/components/chip';
import { Icon } from '@/components/icons';
import { useHousehold } from '@/features/household/household';
import { useStock } from '@/features/stock/stock';
import { Badge, itemIsLow, itemSubtitle, Tile } from '@/features/stock/presentation';
import { localToday } from '@/lib/dates';

export default function Fridge() {
  const h = useHousehold();
  const s = useStock();
  const [filter, setFilter] = useState<InventoryFilter>('all');
  const [refreshing, setRefreshing] = useState(false);
  const today = localToday();
  const soon = appConfig.stock.expirySoonDays;

  const counts = useMemo(() => inventoryCounts(s.items, today, soon), [s.items, today, soon]);
  const shown = useMemo(() => {
    const order = filterInventory(s.items, filter, today, soon).map((i) => i.id);
    return order.map((id) => s.items.find((i) => i.id === id)!);
  }, [s.items, filter, today, soon]);
  const low = s.items.filter(itemIsLow);

  const onRefresh = async () => {
    setRefreshing(true);
    await s.refresh();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.basil} />}
      >
        <View style={styles.header}>
          <View style={styles.flex}>
            <AppText color="muted">{h.household?.name}</AppText>
            <AppText variant="display" style={styles.title}>
              Your fridge
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Scan"
            onPress={() => router.push('/scan')}
            style={styles.scan}
          >
            <Icon name="scan" color={colors.cream} size={28} />
          </Pressable>
        </View>

        {low.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${low.length} items running low. Open shopping list`}
            onPress={() => router.push('/shopping')}
            style={styles.banner}
          >
            <View style={styles.bang}>
              <AppText style={styles.bangText}>!</AppText>
            </View>
            <View style={styles.flex}>
              <AppText variant="title">
                {low.length} {low.length === 1 ? 'item' : 'items'} running low
              </AppText>
              <AppText color="tomato" numberOfLines={2}>
                {low
                  .map((i) => i.name)
                  .slice(0, 3)
                  .join(', ')}
                {low.length > 3 ? ' and more' : ''} {low.length === 1 ? 'is' : 'are'} at or below your limit.
              </AppText>
            </View>
            <AppText color="tomato" style={styles.shop}>
              Shop
            </AppText>
          </Pressable>
        ) : null}

        <ChipRow>
          <Chip label={`All ${counts.all}`} selected={filter === 'all'} onPress={() => setFilter('all')} />
          <Chip
            label={`Expiring ${counts.expiring}`}
            selected={filter === 'expiring'}
            onPress={() => setFilter('expiring')}
          />
          <Chip label={`Low ${counts.low}`} selected={filter === 'low'} onPress={() => setFilter('low')} />
        </ChipRow>

        <View style={styles.actions}>
          <View style={styles.flex}>
            <Button
              label="Update stock"
              variant="secondary"
              disabled={s.items.length === 0}
              onPress={() => shown[0] && router.push({ pathname: '/stock/[itemId]', params: { itemId: shown[0].id } })}
            />
          </View>
          <View style={styles.flex}>
            <Pressable accessibilityRole="button" onPress={() => router.push('/add-item')} style={styles.add}>
              <AppText variant="title" style={styles.addText}>
                + Add item
              </AppText>
            </Pressable>
          </View>
        </View>

        {s.error ? <AppText color="tomato">{s.error}</AppText> : null}

        {!s.loading && s.items.length === 0 ? (
          <View style={styles.card}>
            <AppText variant="title">Your fridge is empty</AppText>
            <AppText color="muted">Add what you have, or scan your fridge or a receipt once scanning arrives.</AppText>
          </View>
        ) : null}

        {shown.length > 0 ? (
          <View style={styles.card}>
            {shown.map((item, i) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityHint="Opens Update stock for this item"
                onPress={() => router.push({ pathname: '/stock/[itemId]', params: { itemId: item.id } })}
                style={[styles.row, i > 0 && styles.divider]}
              >
                <Tile name={item.name} category={item.category} icon={item.icon} />
                <View style={styles.flex}>
                  <AppText variant="title" style={styles.name}>
                    {item.name}
                  </AppText>
                  <AppText color="muted">{itemSubtitle(item, h.showCalories)}</AppText>
                </View>
                <Badge item={item} today={today} />
              </Pressable>
            ))}
          </View>
        ) : null}
        {filter !== 'all' && shown.length === 0 && s.items.length > 0 ? (
          <AppText color="muted">Nothing here right now.</AppText>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const SCAN = 64;
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  content: { padding: space.xl, gap: space.lg, paddingBottom: space.xxl },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
  title: { fontSize: 34, lineHeight: 40 },
  scan: {
    width: SCAN,
    height: SCAN,
    borderRadius: SCAN / 2,
    backgroundColor: colors.tomato,
    alignItems: 'center',
    justifyContent: 'center',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.alertTint,
    borderRadius: radii.lg,
    padding: space.lg,
  },
  bang: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.tomato,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bangText: { color: colors.cream, fontWeight: '700' },
  shop: { fontWeight: '700', fontSize: 17 },
  actions: { flexDirection: 'row', gap: space.md },
  add: {
    minHeight: 56,
    minWidth: minTouchTarget,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addText: { fontSize: 17 },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.lg,
    paddingHorizontal: space.lg,
    paddingVertical: space.xs,
    gap: space.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
    minHeight: minTouchTarget,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  name: { fontSize: 18 },
});
