// Shopping list (Bento design, owner decisions 2026-12-03): the design's list with its small source line, plus a box
// to add items and swipe left to delete. No prices. "I've done the shop" clears what was ticked off and offers the
// receipt scan now or later (owner request 2026-12-20). The first time there is a list, the top row shows it can be
// swiped. Anything taken off can be put back with Undo until the app is fully closed. Low-stock food is added only when the household turns that on in Settings (decision 0026).
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { colors, fonts, radii, space } from '@fresh/ui';
import { AppHeader } from '@/components/app-header';
import { AppText } from '@/components/app-text';
import { bento, CheckBox, ListCard, rowStyle } from '@/components/bento';
import { Button } from '@/components/button';
import { EmptyState, ListSkeleton, Rise } from '@/components/motion';
import { closeSwipedRow, SwipeRow } from '@/components/swipe-row';
import { TextField } from '@/components/text-field';
import { quantityText } from '@/features/stock/presentation';
import { tickHaptic } from '@/lib/motion';
import { markSeen, seenBefore } from '@/lib/once';
import { useStock, type ShoppingItem } from '@/features/stock/stock';

const DELETE = [{ key: 'delete', label: 'Delete', icon: 'trash', background: 'danger', color: 'onInk' }] as const;
const DAY = 24 * 60 * 60 * 1000;

export default function Shopping() {
  const s = useStock();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [openedAt] = useState(Date.now); // read the clock once, when the screen opens
  const [tip, setTip] = useState(false); // the one-time swipe tip
  useEffect(() => {
    let live = true;
    void seenBefore('swipe-to-delete').then((seen) => live && setTip(!seen));
    return () => {
      live = false;
    };
  }, []);
  const tipDone = () => {
    setTip(false);
    void markSeen('swipe-to-delete');
  };

  // Things to buy first, then anything ticked off in the last day so a mis-tap is easy to undo.
  const shown = useMemo(
    () =>
      s.shopping
        .filter((x) => !x.doneAt || openedAt - new Date(x.doneAt).getTime() < DAY)
        .sort((a, b) => Number(!!a.doneAt) - Number(!!b.doneAt)),
    [s.shopping, openedAt],
  );
  const toBuy = shown.filter((x) => !x.doneAt).length;
  const ticked = shown.filter((x) => x.doneAt).length;
  const lastRemoved = s.removedShopping[0];
  const removedWhat = !lastRemoved
    ? ''
    : lastRemoved.length === 1
      ? (lastRemoved[0]?.name ?? '1 item')
      : `${lastRemoved.length} items`;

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

  // Resolves false if it could not be saved, so the row comes back.
  const remove = (id: string) =>
    s.removeShoppingItem(id).then(
      () => true,
      (e) => {
        Alert.alert('Could not save', (e as Error).message);
        return false;
      },
    );

  // Either answer clears what was ticked off: it is bought, whether the receipt is scanned now or later.
  const doneShop = () =>
    Alert.alert(
      'Done the shop?',
      `${ticked ? `The ${ticked} ticked ${ticked === 1 ? 'item leaves' : 'items leave'} the list. ` : ''}Scan the receipt to add everything to your fridge in one go.`,
      [
        { text: 'Later', style: 'cancel', onPress: () => save(s.clearDoneShopping()) },
        {
          text: 'Scan receipt now',
          onPress: () => {
            save(s.clearDoneShopping());
            router.push('/receipt');
          },
        },
      ],
    );

  return (
    <SafeAreaView style={bento.screen} edges={['top']}>
      <AppHeader back />
      <ScrollView
        onScrollBeginDrag={closeSwipedRow}
        contentContainerStyle={bento.tabContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={bento.between}>
          <AppText variant="heading">Shopping list</AppText>
          <AppText variant="mono" color="muted">
            {`${toBuy} ${toBuy === 1 ? 'item' : 'items'}${s.connected ? '' : ' · Offline'}`}
          </AppText>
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

        {lastRemoved ? (
          <Animated.View entering={FadeIn.duration(180)} style={styles.undo} accessibilityLiveRegion="polite">
            <AppText variant="small" numberOfLines={1} style={[bento.flex, styles.undoText]}>
              {`${removedWhat} removed`}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Undo: put back ${removedWhat}`}
              onPress={() => save(s.undoRemoveShopping())}
              hitSlop={8}
              style={styles.undoButton}
            >
              <AppText style={styles.undoLabel}>Undo</AppText>
            </Pressable>
          </Animated.View>
        ) : null}

        {shown.length > 0 ? (
          <ListCard>
            {shown.map((x, i) => (
              <Rise key={x.id} index={i} moves>
                <SwipeRow
                  actions={DELETE}
                  onAction={() => remove(x.id)}
                  hint={tip && i === 0}
                  onHintDone={tipDone}
                >
                  {(a11y) => (
                    <Pressable
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: !!x.doneAt }}
                      accessibilityLabel={`${x.name}, ${source(x)}`}
                      {...a11y}
                      onPress={() => {
                        tickHaptic();
                        save(s.setShoppingDone(x.id, !x.doneAt));
                      }}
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
              </Rise>
            ))}
          </ListCard>
        ) : s.loading ? (
          <ListSkeleton rows={4} label="Loading your shopping list" />
        ) : (
          <EmptyState bao="sleeping" title="Nothing to buy" text="Type an item above, or add what a recipe is missing." />
        )}
        <Button label="I've done the shop" variant="secondary" leftIcon="receipt" onPress={doneShop} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  add: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  undo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: colors.ink,
    borderRadius: radii.lg,
    paddingLeft: space.lg,
    minHeight: 48,
  },
  undoText: { color: colors.onInk },
  undoButton: { minHeight: 48, justifyContent: 'center', paddingHorizontal: space.lg },
  undoLabel: { color: colors.lime, fontFamily: fonts.bodyBold },
  done: { textDecorationLine: 'line-through' },
});
