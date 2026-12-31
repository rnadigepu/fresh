// Update stock (design 09): what is LEFT, in the unit of your choice; the ledger records the difference.
import { useMemo, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import {
  daysUntil,
  fromBase,
  LOCATIONS,
  MAX_ITEM_NAME,
  normaliseItemName,
  parseQuantity,
  planStockChange,
  roundForDisplay,
  stepQuantity,
  suggestReason,
  toBase,
  unitsFor,
  type ManualReason,
  type StockChangeProblem,
  type Unit,
} from '@fresh/domain';
import { colors, fonts, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { bento, Card, Choice, RoundButton } from '@/components/bento';
import { Button } from '@/components/button';
import { Chip, ChipRow } from '@/components/chip';
import type { IconName } from '@/components/icons';
import { Nudge } from '@/components/motion';
import { PressScale } from '@/components/press-scale';
import { StepScreen } from '@/components/step-screen';
import { TextField } from '@/components/text-field';
import { toast } from '@/components/toast';
import { tickHaptic } from '@/lib/motion';
import { askRemoveReason } from '@/features/stock/remove-prompt';
import { useHousehold } from '@/features/household/household';
import { useStock, type Item } from '@/features/stock/stock';
import { toastWithUndo } from '@/features/stock/undo-toast';
import {
  categoryLabel,
  quantityText,
  Tile,
  unitLabel,
  unitLongLabel,
  type Category,
} from '@/features/stock/presentation';
import { locationLabel } from '@/features/household/labels';
import { fromLocalDate, localDate, localToday } from '@/lib/dates';
import { IconPicker } from '@/features/stock/icon-picker';

const reasons: { key: ManualReason; label: string; icon: IconName }[] = [
  { key: 'used_up', label: 'Used up', icon: 'utensils' },
  { key: 'bought', label: 'Bought', icon: 'list' },
  { key: 'thrown_away', label: 'Thrown away', icon: 'trash' },
  { key: 'correction', label: 'Corrected', icon: 'tune' },
];

const problemText: Record<StockChangeProblem, string> = {
  not_a_number: 'Enter an amount, for example 0.4.',
  negative: 'The amount cannot be below zero.',
  no_change: 'Nothing changed. Adjust the amount or the date first.',
  bought_must_increase: '"Bought" means there is more than before. Choose another reason, or Corrected.',
  use_must_decrease: '"Used up" and "Thrown away" mean there is less than before. Choose Bought or Corrected.',
};

export default function UpdateStock() {
  const { itemId } = useLocalSearchParams<{ itemId: string }>();
  const s = useStock();
  const item = s.items.find((i) => i.id === itemId) ?? s.items[0];
  if (!item) {
    return (
      <StepScreen headerLabel="Update stock">
        <AppText color="muted">This item is no longer in the fridge.</AppText>
      </StepScreen>
    );
  }
  // A new key gives a fresh form whenever another item is chosen.
  return <StockForm key={item.id} item={item} />;
}

function StockForm({ item }: { item: Item }) {
  const s = useStock();
  const h = useHousehold();

  const [unit, setUnit] = useState<Unit>(item.displayUnit);
  const [amount, setAmount] = useState(() => roundForDisplay(fromBase(item.balance, item.displayUnit), 3));
  const [typed, setTyped] = useState('');
  const [reason, setReason] = useState<ManualReason>('used_up');
  const [reasonPicked, setReasonPicked] = useState(false);
  const [expiry, setExpiry] = useState<string | null>(item.expiryDate);
  const [pickingDate, setPickingDate] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [pickingIcon, setPickingIcon] = useState(false);
  const [name, setName] = useState(item.name);
  const [nameProblem, setNameProblem] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);

  const targetBase = useMemo(() => toBase(amount, unit), [amount, unit]);

  const setTarget = (value: number) => {
    setAmount(value);
    setProblem(null);
    // Suggest the reason from the direction until the person picks one.
    if (!reasonPicked) setReason(suggestReason(item.balance, toBase(value, unit)));
  };
  const switchUnit = (u: Unit) => {
    setAmount(roundForDisplay(fromBase(targetBase, u), 3));
    setUnit(u);
  };
  const onTyped = (t: string) => {
    setTyped(t);
    const v = parseQuantity(t);
    if (v !== null) setTarget(v);
  };

  const willBeLow = targetBase <= item.lowThreshold;
  const expiryChanged = expiry !== item.expiryDate;

  async function save() {
    if (typed.trim() && parseQuantity(typed) === null) return setProblem(problemText.not_a_number);
    const plan = planStockChange({ currentBase: item.balance, target: amount, unit, reason });
    if (!plan.ok && !(plan.problem === 'no_change' && expiryChanged)) return setProblem(problemText[plan.problem]);
    setBusy(true);
    try {
      const delta = plan.ok ? plan.delta : 0;
      const entryId = await s.recordChange(item.id, delta, reason, expiryChanged ? { date: expiry } : undefined);
      router.back();
      // Undo puts back food, not a date, so it is offered only when nothing but the amount went down.
      if (delta < 0 && !expiryChanged && (reason === 'used_up' || reason === 'thrown_away')) {
        toastWithUndo(`${item.name} updated`, 'check', quantityText(-delta, item.dimension, unit) + ` of ${item.name}`, () =>
          s.undoTake(item.id, entryId),
        );
      } else toast(`${item.name} updated`);
    } catch (e) {
      setProblem((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function saveName() {
    const clean = normaliseItemName(name);
    if (!clean) return setNameProblem('Enter a name of 1 to 80 characters.');
    if (clean === item.name) {
      setEditingName(false);
      return;
    }
    setSavingName(true);
    try {
      await s.renameItem(item.id, clean);
      setEditingName(false);
      setNameProblem(null);
    } catch (e) {
      setNameProblem((e as Error).message);
    } finally {
      setSavingName(false);
    }
  }

  async function remove() {
    const r = await askRemoveReason(item.name);
    if (!r) return;
    try {
      const entryId = await s.removeItem(item.id, r);
      router.back();
      toastWithUndo(`${item.name} removed`, 'check', item.name, () => s.undoTake(item.id, entryId));
    } catch (e) {
      Alert.alert('Could not remove', (e as Error).message);
    }
  }

  const cat = (item.category ?? 'other') as Category;
  const calories =
    h.showCalories && item.caloriesPer100 !== null
      ? ` · ~${Math.round(item.caloriesPer100)} kcal per ${item.dimension === 'volume' ? '100 ml' : item.dimension === 'mass' ? '100 g' : 'item'}`
      : '';

  return (
    <StepScreen
      headerLabel="Update stock"
      headerNote={item.name}
      footer={<Button label="Save stock update" icon="check" onPress={save} busy={busy} />}
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.switcher}>
        {s.items.map((i) => (
          <Chip
            key={i.id}
            label={i.name}
            selected={i.id === item.id}
            onPress={() => router.setParams({ itemId: i.id })}
          />
        ))}
      </ScrollView>

      <Card>
        <View style={bento.row}>
          <PressScale
            accessibilityRole="button"
            accessibilityLabel="Change picture"
            onPress={() => setPickingIcon((v) => !v)}
          >
            <Tile name={item.name} category={item.category} icon={item.icon} size={48} />
          </PressScale>
          <View style={bento.flex}>
            <AppText variant="section">{item.name}</AppText>
            <AppText variant="caption" color="muted">
              {categoryLabel[cat] ?? 'Other'}
              {calories}
            </AppText>
          </View>
          <RoundButton
            icon="edit"
            label={`Edit name of ${item.name}`}
            tone="tile"
            onPress={() => {
              setName(item.name);
              setNameProblem(null);
              setEditingName((v) => !v);
            }}
          />
        </View>
        {editingName ? (
          <>
            <TextField
              label="Name"
              value={name}
              onChangeText={(t) => {
                setName(t);
                setNameProblem(null);
              }}
              placeholder="For example Greek yogurt"
              maxLength={MAX_ITEM_NAME}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={saveName}
              error={nameProblem}
            />
            <View style={bento.row}>
              <View style={bento.flex}>
                <Button label="Cancel" variant="text" onPress={() => setEditingName(false)} />
              </View>
              <View style={bento.flex}>
                <Button label="Save name" variant="lime" onPress={saveName} busy={savingName} />
              </View>
            </View>
          </>
        ) : null}
      </Card>
      {pickingIcon ? (
        <IconPicker
          name={item.name}
          category={item.category}
          chosen={item.icon}
          onPick={(icon) =>
            void s.setItemIcon(item.id, icon).catch((e) => Alert.alert('Could not save', (e as Error).message))
          }
          onClose={() => setPickingIcon(false)}
        />
      ) : (
        <Button label="Change picture" variant="text" onPress={() => setPickingIcon(true)} />
      )}

      <Card>
        <AppText variant="mono" color="muted">
          Quantity left & unit
        </AppText>
        <View style={bento.between}>
          <View style={bento.row}>
            <RoundButton
              icon="minus"
              label="Less"
              tone="tile"
              onPress={() => {
                tickHaptic();
                setTarget(stepQuantity(amount, unit, -1));
              }}
            />
            <View accessible accessibilityLabel={`${amount} ${unitLongLabel[unit]}`}>
              <Nudge value={amount}>
                <AppText style={styles.big}>{amount.toLocaleString(undefined, { maximumFractionDigits: 3 })}</AppText>
              </Nudge>
            </View>
            <RoundButton
              icon="plus"
              label="More"
              tone="ink"
              onPress={() => {
                tickHaptic();
                setTarget(stepQuantity(amount, unit, 1));
              }}
            />
          </View>
          {unitsFor(item.dimension).length > 1 ? (
            <View style={styles.units}>
              {unitsFor(item.dimension).map((u) => (
                <Chip key={u} label={unitLabel[u]} selected={unit === u} onPress={() => switchUnit(u)} />
              ))}
            </View>
          ) : (
            <AppText variant="mono" color="muted">
              {unitLongLabel[unit]}
            </AppText>
          )}
        </View>
        <TextField
          value={typed}
          onChangeText={onTyped}
          placeholder="Or type the exact amount"
          keyboardType="decimal-pad"
        />
        <AppText variant="caption" color="muted">
          Now: {quantityText(item.balance, item.dimension, unit)}
        </AppText>
      </Card>

      <Card>
        <View style={bento.between}>
          <View style={bento.flex}>
            <AppText variant="mono" color="muted">
              Expiry date
            </AppText>
            <AppText variant="section">{expiry ? expiryText(expiry) : 'Not set'}</AppText>
          </View>
          <Button
            label={expiry ? 'Change' : 'Set date'}
            variant="secondary"
            onPress={() => setPickingDate((v) => !v)}
          />
        </View>
        {pickingDate && Platform.OS !== 'web' ? (
          <>
            <DateTimePicker
              value={expiry ? fromLocalDate(expiry) : new Date()}
              mode="date"
              display={Platform.OS === 'ios' ? 'inline' : 'default'}
              accentColor={colors.success}
              onChange={(e, d) => {
                if (Platform.OS === 'android') setPickingDate(false);
                if (e.type === 'set' && d) setExpiry(localDate(d));
              }}
            />
            {expiry ? <Button label="No expiry date" variant="text" onPress={() => setExpiry(null)} /> : null}
          </>
        ) : null}
      </Card>

      <AppText variant="mono" color="muted">
        Shelf (optional)
      </AppText>
      <ChipRow>
        {LOCATIONS.map((l) => (
          <Chip
            key={l}
            label={locationLabel[l]}
            tone="lime"
            selected={item.location === l}
            onPress={() =>
              void s
                .setItemLocation(item.id, item.location === l ? null : l)
                .catch((e) => Alert.alert('Could not save', (e as Error).message))
            }
          />
        ))}
      </ChipRow>

      <AppText variant="mono" color="muted">
        Log why
      </AppText>
      <View style={bento.grid}>
        {reasons.map((r) => (
          <View key={r.key} style={bento.half}>
            <Choice
              role="radio"
              label={r.label}
              icon={r.icon}
              selected={reason === r.key}
              onPress={() => {
                setReason(r.key);
                setReasonPicked(true);
                setProblem(null);
              }}
            />
          </View>
        ))}
      </View>

      {willBeLow ? (
        <View style={styles.alert}>
          <AppText variant="small" color="amber">
            {item.name} will be at or below your {quantityText(item.lowThreshold, item.dimension, unit)} limit
            {h.autoAddLowStock ? ', so it goes on your shopping list.' : '.'}
          </AppText>
        </View>
      ) : null}

      {problem ? (
        <AppText variant="small" color="danger" accessibilityLiveRegion="polite">
          {problem}
        </AppText>
      ) : null}
      <Button label="Remove item from fridge" variant="danger" onPress={() => void remove()} />
    </StepScreen>
  );
}

/** "Dec 2, 2026 · Today" */
function expiryText(date: string): string {
  const d = daysUntil(date, localToday());
  const when = fromLocalDate(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  if (d === null) return when;
  return `${when} · ${d < 0 ? 'Expired' : d === 0 ? 'Today' : `${d} ${d === 1 ? 'day' : 'days'}`}`;
}

const styles = StyleSheet.create({
  switcher: { gap: space.sm, paddingRight: space.xl },
  big: { fontFamily: fonts.heading, fontSize: 28, lineHeight: 34, minWidth: 56, textAlign: 'center' },
  units: { flexDirection: 'row', gap: space.xs },
  alert: { backgroundColor: colors.amberTint, borderRadius: radii.lg, padding: space.lg },
});
