// Shopping list, kept minimal (owner request 2026-12-02; replaces the filters, labels and Share of design 13):
// one list, a box to add to it, tap to tick, swipe left to delete, and "I've done the shop" for the receipt.
// Low-stock and recipe lines still arrive by themselves.
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { colors, minTouchTarget, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { StepScreen } from '@/components/step-screen';
import { SwipeRow } from '@/components/swipe-row';
import { TextField } from '@/components/text-field';
import { useStock } from '@/features/stock/stock';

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
    <StepScreen title="Shopping list" footer={<Button label="I've done the shop" onPress={doneShop} />}>
      <TextField
        value={name}
        onChangeText={setName}
        placeholder="Add an item"
        maxLength={80}
        returnKeyType="done"
        submitBehavior="submit" // the keyboard stays up, so several items can be added in a row
        onSubmitEditing={add}
      />
      {name.trim() ? <Button label="Add" variant="secondary" onPress={add} busy={busy} /> : null}

      {shown.length > 0 ? (
        <View>
          {shown.map((x) => (
            <SwipeRow key={x.id} onDelete={() => save(s.removeShoppingItem(x.id))}>
              {(a11y) => (
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: !!x.doneAt }}
                  accessibilityLabel={x.quantityText ? `${x.name}, ${x.quantityText}` : x.name}
                  {...a11y}
                  onPress={() => save(s.setShoppingDone(x.id, !x.doneAt))}
                  style={styles.row}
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
                    <AppText style={[styles.name, x.doneAt ? styles.done : null]}>{x.name}</AppText>
                    {x.quantityText ? (
                      <AppText variant="caption" color="muted">
                        {x.quantityText}
                      </AppText>
                    ) : null}
                  </View>
                </Pressable>
              )}
            </SwipeRow>
          ))}
        </View>
      ) : (
        <AppText color="muted">Nothing to buy.</AppText>
      )}
    </StepScreen>
  );
}

const BOX = 28;
const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    paddingVertical: space.lg,
    minHeight: minTouchTarget,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  box: {
    width: BOX,
    height: BOX,
    borderRadius: BOX / 2,
    borderWidth: 2,
    borderColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.basil, borderColor: colors.basil },
  flex: { flex: 1 },
  name: { fontSize: 18 },
  done: { textDecorationLine: 'line-through', color: colors.muted },
});
