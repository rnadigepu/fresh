// Shopping list (design 13). Low-stock entries are added and ticked off automatically by the database;
// people can add their own, tick anything off, and swipe left to remove a line. Estimated prices wait for receipt scanning (Milestone 3).
import { useMemo, useState } from 'react';
import { Alert, Pressable, Share, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { colors, minTouchTarget, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Chip, ChipRow } from '@/components/chip';
import { StepScreen } from '@/components/step-screen';
import { SwipeRow } from '@/components/swipe-row';
import { TextField } from '@/components/text-field';
import { useStock, type ShoppingItem } from '@/features/stock/stock';
import { quantityText } from '@/features/stock/presentation';

type Filter = 'all' | 'low_stock' | 'recipe';
const DAY = 24 * 60 * 60 * 1000;

export default function Shopping() {
  const s = useStock();
  const [filter, setFilter] = useState<Filter>('all');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [openedAt] = useState(Date.now); // read the clock once, when the screen opens

  // Open entries, plus anything ticked off in the last day so a mis-tap is easy to undo.
  const visible = useMemo(
    () => s.shopping.filter((x) => !x.doneAt || openedAt - new Date(x.doneAt).getTime() < DAY),
    [s.shopping, openedAt],
  );
  const open = visible.filter((x) => !x.doneAt);
  const shown = visible
    .filter((x) => filter === 'all' || x.source === filter)
    .sort((a, b) => Number(!!a.doneAt) - Number(!!b.doneAt));
  const count = (f: Filter) => open.filter((x) => f === 'all' || x.source === f).length;

  function detail(x: ShoppingItem): { text: string; tone: 'tomato' | 'basil' | 'muted' } {
    if (x.doneAt) return { text: 'Ticked off', tone: 'muted' };
    if (x.source === 'low_stock') {
      const item = s.items.find((i) => i.id === x.itemId);
      return {
        text: item ? `Low stock · ${quantityText(item.balance, item.dimension, item.displayUnit)} left` : 'Low stock',
        tone: 'tomato',
      };
    }
    if (x.source === 'recipe') return { text: 'Needed for a recipe', tone: 'basil' };
    return { text: 'Added by you', tone: 'muted' };
  }

  async function add() {
    const nm = name.replace(/\s+/g, ' ').trim();
    if (!nm) return;
    setBusy(true);
    try {
      await s.addShoppingItem(nm.slice(0, 80), null);
      setName('');
    } finally {
      setBusy(false);
    }
  }

  // Owner request 2026-12-02: after the shop, scan the receipt now or later.
  const doneShop = () =>
    Alert.alert('Done the shop?', 'Scan the receipt to add everything to your fridge in one go.', [
      { text: 'Later', style: 'cancel' },
      { text: 'Scan receipt now', onPress: () => router.push('/receipt') },
    ]);

  const share = () =>
    Share.share({
      message: [
        'Shopping list:',
        ...open.map((x) => `- ${x.name}${x.quantityText ? ` (${x.quantityText})` : ''}`),
      ].join('\n'),
    });

  return (
    <StepScreen
      title="Shopping list"
      subtitle="Added for you, based on your fridge"
      footer={
        <View style={styles.footer}>
          <View style={styles.share}>
            <Button label="Share" variant="text" onPress={share} disabled={open.length === 0} />
          </View>
          <View style={styles.flex}>
            <Button label="I've done the shop" onPress={doneShop} />
          </View>
        </View>
      }
    >
      <ChipRow>
        <Chip label={`All ${count('all')}`} selected={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip
          label={`Low stock ${count('low_stock')}`}
          selected={filter === 'low_stock'}
          onPress={() => setFilter('low_stock')}
        />
        <Chip
          label={`From recipes ${count('recipe')}`}
          selected={filter === 'recipe'}
          onPress={() => setFilter('recipe')}
        />
      </ChipRow>

      {shown.length > 0 ? (
        <View style={styles.card}>
          {shown.map((x, i) => {
            const d = detail(x);
            return (
              <SwipeRow
                key={x.id}
                actionLabel="Remove"
                onAction={() =>
                  void s.removeShoppingItem(x.id).catch((e) => Alert.alert('Could not remove', (e as Error).message))
                }
              >
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: !!x.doneAt }}
                  accessibilityLabel={x.name}
                  onPress={() => void s.setShoppingDone(x.id, !x.doneAt)}
                  style={[styles.row, i > 0 && styles.divider]}
                >
                  <View style={[styles.box, x.doneAt ? styles.boxOn : null]}>
                    {x.doneAt ? (
                      <Svg width={18} height={18} viewBox="0 0 24 24" aria-hidden>
                        <Path
                          d="M5 12l5 5 9-10"
                          stroke={colors.cream}
                          strokeWidth={3}
                          fill="none"
                          strokeLinecap="round"
                        />
                      </Svg>
                    ) : null}
                  </View>
                  <View style={styles.flex}>
                    <AppText variant="title" style={[styles.name, x.doneAt ? styles.done : null]}>
                      {x.name}
                    </AppText>
                    <AppText color={d.tone} style={styles.detail}>
                      {d.text}
                    </AppText>
                  </View>
                  {x.quantityText ? <AppText color="muted">{x.quantityText}</AppText> : null}
                </Pressable>
              </SwipeRow>
            );
          })}
        </View>
      ) : (
        <View style={styles.card}>
          <AppText color="muted">
            Nothing to buy. Items you run low on appear here by themselves, and you can add your own below.
          </AppText>
        </View>
      )}

      <TextField
        value={name}
        onChangeText={setName}
        placeholder="Add something, for example bread"
        maxLength={80}
        returnKeyType="done"
        onSubmitEditing={add}
      />
      {name.trim() ? <Button label="Add to list" variant="secondary" onPress={add} busy={busy} /> : null}
    </StepScreen>
  );
}

const BOX = 32;
const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.lg,
    paddingHorizontal: space.lg,
    paddingVertical: space.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
    minHeight: minTouchTarget,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  box: {
    width: BOX,
    height: BOX,
    borderRadius: BOX / 2,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.basil, borderColor: colors.basil },
  flex: { flex: 1 },
  name: { fontSize: 18 },
  done: { textDecorationLine: 'line-through', color: colors.muted },
  detail: { fontWeight: '600' },
  footer: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
  share: {
    minWidth: 120,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
  },
});
