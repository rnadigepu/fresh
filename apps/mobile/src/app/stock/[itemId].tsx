// Update stock (design 09): what is LEFT, in the unit of your choice; the ledger records the difference.
import { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import {
  fromBase,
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
import { Button } from '@/components/button';
import { Chip, ChipRow } from '@/components/chip';
import { StepScreen } from '@/components/step-screen';
import { TextField } from '@/components/text-field';
import { useHousehold } from '@/features/household/household';
import { useStock, type Item } from '@/features/stock/stock';
import {
  categoryLabel,
  quantityText,
  Tile,
  unitLabel,
  unitLongLabel,
  type Category,
} from '@/features/stock/presentation';
import { fromLocalDate, localDate, shortDate } from '@/lib/dates';
import { IconPicker } from '@/features/stock/icon-picker';

const reasons: { key: ManualReason; label: string }[] = [
  { key: 'bought', label: 'Bought' },
  { key: 'used_up', label: 'Used up' },
  { key: 'thrown_away', label: 'Thrown away' },
  { key: 'correction', label: 'Correction' },
];

const problemText: Record<StockChangeProblem, string> = {
  not_a_number: 'Enter an amount, for example 0.4.',
  negative: 'The amount cannot be below zero.',
  no_change: 'Nothing changed. Adjust the amount or the date first.',
  bought_must_increase: '"Bought" means there is more than before. Choose another reason, or Correction.',
  use_must_decrease: '"Used up" and "Thrown away" mean there is less than before. Choose Bought or Correction.',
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
      await s.recordChange(item.id, plan.ok ? plan.delta : 0, reason, expiryChanged ? { date: expiry } : undefined);
      router.back();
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

  const remove = () =>
    Alert.alert(
      `Remove ${item.name}?`,
      'What happened to what was left? This keeps your savings and waste figures right.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'It was used up', onPress: () => void doRemove('used_up') },
        { text: 'It was thrown away', style: 'destructive', onPress: () => void doRemove('thrown_away') },
      ],
    );
  async function doRemove(r: 'used_up' | 'thrown_away') {
    try {
      await s.removeItem(item.id, r);
      router.back();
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
      footer={
        <>
          <Button label="Save stock" onPress={save} busy={busy} />
          <Button label="Remove item from fridge" variant="danger" onPress={remove} />
        </>
      }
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

      <View style={[styles.card, styles.row]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Change picture"
          onPress={() => setPickingIcon((v) => !v)}
        >
          <Tile name={item.name} category={item.category} icon={item.icon} size={56} />
        </Pressable>
        <View style={styles.flex}>
          <AppText variant="heading">{item.name}</AppText>
          <AppText color="muted">
            {categoryLabel[cat] ?? 'Other'}
            {calories}
          </AppText>
        </View>
        {!editingName ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Edit name of ${item.name}`}
            onPress={() => {
              setName(item.name);
              setNameProblem(null);
              setEditingName(true);
            }}
            style={styles.editName}
          >
            <AppText style={styles.editNameText}>Edit name</AppText>
          </Pressable>
        ) : null}
      </View>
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
      ) : !editingName ? (
        <Button label="Change picture" variant="text" onPress={() => setPickingIcon(true)} />
      ) : null}
      {editingName ? (
        <View style={styles.card}>
          <AppText variant="title">Name</AppText>
          <TextField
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
          />
          {nameProblem ? (
            <AppText color="tomato" accessibilityLiveRegion="polite">
              {nameProblem}
            </AppText>
          ) : null}
          <View style={styles.row}>
            <View style={styles.flex}>
              <Button label="Cancel" variant="text" onPress={() => setEditingName(false)} />
            </View>
            <View style={styles.flex}>
              <Button label="Save name" variant="secondary" onPress={saveName} busy={savingName} />
            </View>
          </View>
        </View>
      ) : null}

      <View style={styles.card}>
        <View style={styles.row}>
          <AppText variant="title" style={styles.flex}>
            How much is left?
          </AppText>
          {unitsFor(item.dimension).length > 1
            ? unitsFor(item.dimension).map((u) => (
                <Chip key={u} label={unitLabel[u]} selected={unit === u} onPress={() => switchUnit(u)} />
              ))
            : null}
        </View>
        <View style={styles.stepper}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Less"
            onPress={() => setTarget(stepQuantity(amount, unit, -1))}
            style={[styles.round, styles.minus]}
          >
            <AppText style={styles.sign}>−</AppText>
          </Pressable>
          <View style={styles.amount} accessible accessibilityLabel={`${amount} ${unitLongLabel[unit]}`}>
            <AppText style={styles.big}>{amount.toLocaleString(undefined, { maximumFractionDigits: 3 })}</AppText>
            <AppText color="muted">{unitLongLabel[unit]}</AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="More"
            onPress={() => setTarget(stepQuantity(amount, unit, 1))}
            style={[styles.round, styles.plus]}
          >
            <AppText style={[styles.sign, { color: colors.cream }]}>+</AppText>
          </Pressable>
        </View>
        <View style={styles.row}>
          <AppText color="muted">Exact amount</AppText>
          <View style={styles.flex}>
            <TextField value={typed} onChangeText={onTyped} placeholder="Type amount" keyboardType="decimal-pad" />
          </View>
        </View>
        <AppText variant="caption" color="muted">
          Now: {quantityText(item.balance, item.dimension, unit)}
        </AppText>
      </View>

      <AppText variant="title">What happened?</AppText>
      <ChipRow>
        {reasons.map((r) => (
          <Chip
            key={r.key}
            label={r.label}
            selected={reason === r.key}
            onPress={() => {
              setReason(r.key);
              setReasonPicked(true);
              setProblem(null);
            }}
          />
        ))}
      </ChipRow>

      <View style={[styles.card, styles.row]}>
        <View style={styles.flex}>
          <AppText variant="title">Expiry date</AppText>
          <AppText color="muted">We remind you before it expires</AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={expiry ? `Expiry date ${shortDate(expiry)}. Change` : 'Set expiry date'}
          onPress={() => setPickingDate((p) => !p)}
          style={styles.date}
        >
          <AppText>{expiry ? shortDate(expiry) : 'Set date'}</AppText>
        </Pressable>
      </View>
      {pickingDate && Platform.OS !== 'web' ? (
        <View style={styles.card}>
          <DateTimePicker
            value={expiry ? fromLocalDate(expiry) : new Date()}
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            accentColor={colors.basil}
            onChange={(e, d) => {
              if (Platform.OS === 'android') setPickingDate(false);
              if (e.type === 'set' && d) setExpiry(localDate(d));
            }}
          />
          {expiry ? <Button label="No expiry date" variant="text" onPress={() => setExpiry(null)} /> : null}
        </View>
      ) : null}

      {willBeLow ? (
        <View style={styles.alert}>
          <AppText variant="title" color="tomato" style={styles.alertTitle}>
            This will trigger a low-stock alert
          </AppText>
          <AppText>
            {item.name} will be at or below your {quantityText(item.lowThreshold, item.dimension, unit)} limit. We will
            add it to your shopping list.
          </AppText>
        </View>
      ) : null}

      {problem ? (
        <AppText color="tomato" accessibilityLiveRegion="polite">
          {problem}
        </AppText>
      ) : null}
    </StepScreen>
  );
}

const R = 64;
const styles = StyleSheet.create({
  switcher: { gap: space.sm, paddingRight: space.xl },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: space.lg,
    gap: space.md,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  round: { width: R, height: R, borderRadius: R / 2, alignItems: 'center', justifyContent: 'center' },
  minus: { backgroundColor: colors.cream, borderWidth: 1, borderColor: colors.border },
  plus: { backgroundColor: colors.basil },
  sign: { fontSize: 30, color: colors.ink },
  amount: { alignItems: 'center' },
  big: { fontFamily: fonts.headingBold, fontSize: 44, lineHeight: 52 },
  date: {
    minHeight: 48,
    paddingHorizontal: space.lg,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cream,
    justifyContent: 'center',
  },
  alert: { backgroundColor: colors.alertTint, borderRadius: radii.lg, padding: space.lg, gap: space.xs },
  alertTitle: { fontSize: 18 },
  editName: {
    minHeight: 44,
    paddingHorizontal: space.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cream,
    justifyContent: 'center',
  },
  editNameText: { fontWeight: '700', color: colors.basil },
});
