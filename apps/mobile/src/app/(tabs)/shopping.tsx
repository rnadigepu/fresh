// Shopping list (Bento design, owner decisions 2026-12-03): the design's list with its small source line, plus a box
// to add items and swipe left to delete. No prices. "I've done the shop" offers the receipt scan now or later.
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { colors, radii, space } from '@fresh/ui';
import { AppHeader } from '@/components/app-header';
import { AppText } from '@/components/app-text';
import { bento, Card, CheckBox, ListCard, rowStyle } from '@/components/bento';
import { Button } from '@/components/button';
import { Icon } from '@/components/icons';
import { SwipeRow } from '@/components/swipe-row';
import { TextField } from '@/components/text-field';
import { quantityText } from '@/features/stock/presentation';
import { useStock, type ShoppingItem } from '@/features/stock/stock';

const DAY = 24 * 60 * 60 * 1000;

export default function Shopping() {
  const s = useStock();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [openedAt] = useState(Date.now); // read the clock once, when the screen opens

  // Things to buy first, then anything ticked off in the last day so a mis-tap is easy to undo.
  const shown = useMemo(
    () =>
      s.shopping
        .filter((x) => !x.doneAt || openedAt - new Date(x.doneAt).getTime() < DAY)
        .sort((a, b) => Number(!!a.doneAt) - Number(!!b.doneAt)),
    [s.shopping, openedAt],
  );
  const toBuy = shown.filter((x) => !x.doneAt).length;

  function source(x: ShoppingItem): string {
    if (x.doneAt) return [x.quantityText, 'In cart'].filter(Boolean).join(' · ');
    if (x.source === 'low_stock') {
      const item = s.items.find((i) => i.id === x.itemId);
      if (!item || item.balance <= 0) return 'Used up';
      return `${quantityText(item.balance, item.dimension, item.displayUnit)} left · Low stock`;
    }
    if (x.source === 'recipe') return x.quantityText ?? 'For a recipe';
    return [x.quantityText, 'Added by hand'].filter(Boolean).join(' · ');
  }

  async function add() {
    const nm = name.replace(/\s+/g, ' ').trim();
    if (!nm || busy) return;
    setBusy(true);
    try {
      await s.addShoppingItem(nm.slice(0, 80), null);
      setName('');
    } catch (e) {
      Alert.alert('Could not add', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const save = (change: Promise<void>) => void change.catch((e) => Alert.alert('Could not save', (e as Error).message));

  const doneShop = () =>
    Alert.alert('Done the shop?', 'Scan the receipt to add everything to your fridge in one go.', [
      { text: 'Later', style: 'cancel' },
      { text: 'Scan receipt now', onPress: () => router.push('/receipt') },
    ]);

  return (
    <SafeAreaView style={bento.screen} edges={['top']}>
      <AppHeader back />
      <ScrollView contentContainerStyle={bento.tabContent} keyboardShouldPersistTaps="handled">
        <View style={bento.between}>
          <AppText variant="heading">Shopping list</AppText>
          <AppText variant="mono" color="muted">{`${toBuy} ${toBuy === 1 ? 'item' : 'items'}`}</AppText>
        </View>

        <View style={styles.live}>
          <Icon name="sync" color={colors.ink} size={18} />
          <AppText variant="small" style={bento.flex}>
            Auto-added from low fridge stock
          </AppText>
          <AppText variant="mono">{s.connected ? 'Live' : 'Offline'}</AppText>
        </View>

        <View style={styles.add}>
          <View style={bento.flex}>
            <TextField
              value={name}
              onChangeText={setName}
              placeholder="Add an item"
              maxLength={80}
              returnKeyType="done"
              submitBehavior="submit" // the keyboard stays up, so several items can be added in a row
              onSubmitEditing={add}
            />
          </View>
          {name.trim() ? <Button label="Add" onPress={add} busy={busy} /> : null}
        </View>

        {shown.length > 0 ? (
          <ListCard>
            {shown.map((x, i) => (
              <SwipeRow key={x.id} onDelete={() => save(s.removeShoppingItem(x.id))}>
                {(a11y) => (
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: !!x.doneAt }}
                    accessibilityLabel={`${x.name}, ${source(x)}`}
                    {...a11y}
                    onPress={() => save(s.setShoppingDone(x.id, !x.doneAt))}
                    style={rowStyle(i)}
                  >
                    <CheckBox checked={!!x.doneAt} />
                    <View style={bento.flex}>
                      <AppText variant="title" color={x.doneAt ? 'muted' : 'ink'} style={x.doneAt && styles.done}>
                        {x.name}
                      </AppText>
                      <AppText variant="mono" color="muted">
                        {source(x)}
                      </AppText>
                    </View>
                  </Pressable>
                )}
              </SwipeRow>
            ))}
          </ListCard>
        ) : (
          <Card>
            <AppText variant="small" color="muted">
              Nothing to buy.
            </AppText>
          </Card>
        )}
        <Button label="I've done the shop" variant="secondary" leftIcon="receipt" onPress={doneShop} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  live: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: colors.lime,
    borderRadius: radii.lg,
    paddingHorizontal: space.lg,
    minHeight: 44,
  },
  add: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  done: { textDecorationLine: 'line-through' },
});
