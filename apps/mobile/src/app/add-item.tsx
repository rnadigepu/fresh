// New screen (not in the prototype): add an item by hand. Built in the existing style; owner to review.
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import { dimensionOf, fromBase, parseQuantity, roundForDisplay, toBase, type Unit } from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Chip, ChipRow } from '@/components/chip';
import { StepScreen } from '@/components/step-screen';
import { toast } from '@/components/toast';
import { TextField } from '@/components/text-field';
import { useStock } from '@/features/stock/stock';
import { categories, categoryLabel, unitLabel, type Category } from '@/features/stock/presentation';
import { addDays, fromLocalDate, localDate, localToday, shortDate } from '@/lib/dates';

const unitChoices: Unit[] = ['each', 'g', 'kg', 'ml', 'l'];
const expiryPresets = [
  { label: '3 days', days: 3 },
  { label: '1 week', days: 7 },
  { label: '2 weeks', days: 14 },
  { label: '1 month', days: 30 },
];

function defaultLimit(unit: Unit): string {
  const base = appConfig.stock.defaultLowThresholdByDimension[dimensionOf(unit)];
  return String(roundForDisplay(fromBase(base, unit), 3));
}

export default function AddItem() {
  const s = useStock();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('produce');
  const [unit, setUnit] = useState<Unit>('each');
  const [quantity, setQuantity] = useState('1');
  const [limit, setLimit] = useState(defaultLimit('each'));
  const [limitTouched, setLimitTouched] = useState(false);
  const [expiry, setExpiry] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [calories, setCalories] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const chooseUnit = (u: Unit) => {
    setUnit(u);
    if (!limitTouched) setLimit(defaultLimit(u));
  };

  async function save() {
    const nm = name.replace(/\s+/g, ' ').trim();
    const q = parseQuantity(quantity);
    const l = parseQuantity(limit);
    const kcal = calories.trim() ? parseQuantity(calories) : null;
    if (!nm || nm.length > 80) return setError('Enter a name (up to 80 characters).');
    if (q === null) return setError('Enter how much you have, for example 1 or 0.5.');
    if (l === null) return setError('Enter a low-stock limit, or 0 for no alert.');
    if (calories.trim() && kcal === null) return setError('Calories must be a number, or leave it empty.');
    setBusy(true);
    setError(null);
    try {
      await s.addItem({
        name: nm,
        category,
        dimension: dimensionOf(unit),
        displayUnit: unit,
        quantityBase: toBase(q, unit),
        lowThresholdBase: toBase(l, unit),
        caloriesPer100: kcal,
        expiryDate: expiry,
      });
      router.back();
      toast(`${name.trim()} is in your fridge`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const per = dimensionOf(unit) === 'count' ? 'per item' : dimensionOf(unit) === 'mass' ? 'per 100 g' : 'per 100 ml';

  return (
    <StepScreen title="Add item" footer={<Button label="Add to fridge" onPress={save} busy={busy} />}>
      <TextField
        label="Name"
        value={name}
        onChangeText={setName}
        placeholder="For example Greek yogurt"
        maxLength={80}
        autoFocus
      />

      <AppText variant="title">Type</AppText>
      <ChipRow>
        {categories.map((c) => (
          <Chip key={c} label={categoryLabel[c]} selected={category === c} onPress={() => setCategory(c)} />
        ))}
      </ChipRow>

      <AppText variant="title">How much do you have?</AppText>
      <ChipRow>
        {unitChoices.map((u) => (
          <Chip
            key={u}
            label={u === 'each' ? 'Items' : unitLabel[u]}
            selected={unit === u}
            onPress={() => chooseUnit(u)}
          />
        ))}
      </ChipRow>
      <TextField value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" placeholder="Amount" />

      <AppText variant="title">Expiry date</AppText>
      <ChipRow>
        {expiryPresets.map((p) => {
          const date = addDays(localToday(), p.days);
          return (
            <Chip
              key={p.label}
              label={p.label}
              selected={expiry === date}
              onPress={() => setExpiry(expiry === date ? null : date)}
            />
          );
        })}
        {Platform.OS !== 'web' ? (
          <Chip
            label={
              expiry && !expiryPresets.some((p) => addDays(localToday(), p.days) === expiry)
                ? shortDate(expiry)
                : 'Pick a date'
            }
            selected={false}
            onPress={() => setPicking((x) => !x)}
          />
        ) : null}
      </ChipRow>
      {picking && Platform.OS !== 'web' ? (
        <View style={styles.card}>
          <DateTimePicker
            value={expiry ? fromLocalDate(expiry) : new Date()}
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            accentColor={colors.success}
            onChange={(e, d) => {
              if (Platform.OS === 'android') setPicking(false);
              if (e.type === 'set' && d) setExpiry(localDate(d));
            }}
          />
        </View>
      ) : null}
      {expiry ? (
        <AppText color="muted">Expires {shortDate(expiry)}</AppText>
      ) : (
        <AppText color="muted">No expiry date</AppText>
      )}

      <TextField
        label={`Warn me when it is at or below (${unit === 'each' ? 'items' : unitLabel[unit]})`}
        value={limit}
        onChangeText={(t) => {
          setLimit(t);
          setLimitTouched(true);
        }}
        keyboardType="decimal-pad"
      />

      <TextField
        label={`Calories ${per} (optional)`}
        value={calories}
        onChangeText={setCalories}
        keyboardType="decimal-pad"
        placeholder="From the label, if you know it"
      />
      <AppText variant="caption" color="muted">
        Calories are shown as estimates. Leave empty if you are not sure.
      </AppText>

      {error ? (
        <Pressable onPress={() => setError(null)}>
          <AppText color="danger" accessibilityLiveRegion="polite">
            {error}
          </AppText>
        </Pressable>
      ) : null}
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: space.md,
  },
});
