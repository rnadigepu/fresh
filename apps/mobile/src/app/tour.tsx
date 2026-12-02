// Quick tour (design 16): the four-step loop, one card per step. Opened from Savings ("How it works").
// No calorie claims (owner decision: no nutrition data source yet).
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Chip, ChipRow } from '@/components/chip';
import { StepScreen } from '@/components/step-screen';

const STEPS = [
  {
    tab: 'Scan',
    title: 'Snap the receipt after a shop',
    body: 'Every item lands in your fridge in seconds. Or photograph the fridge itself. You check the list before anything is saved.',
    proof: 'Many items added from one photo',
  },
  {
    tab: 'Fridge',
    title: 'See what you have, and what expires',
    body: 'Items that expire soon rise to the top. When something runs low, it goes on your shopping list by itself.',
    proof: 'Low stock lands on the list once, never twice',
  },
  {
    tab: 'Cook',
    title: 'Cook from what is already there',
    body: 'Pick a cuisine and get recipes that use food before it spoils, safe for everyone’s allergies and diets.',
    proof: '“I cooked this” takes the ingredients off for you',
  },
  {
    tab: 'Shop',
    title: 'Shop with a list that wrote itself',
    body: 'Tick things off as you go, then scan the receipt and the loop starts again. Savings show what you kept out of the bin.',
    proof: 'Less waste, week by week',
  },
] as const;

export default function Tour() {
  const [i, setI] = useState(0);
  const step = STEPS[i]!;
  const last = i === STEPS.length - 1;
  const done = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <StepScreen
      headerLabel="Quick tour"
      footer={
        <View style={styles.footer}>
          <View style={styles.backBtn}>
            <Button label="Back" variant="text" disabled={i === 0} onPress={() => setI((x) => x - 1)} />
          </View>
          <View style={styles.flex}>
            <Button label={last ? 'Done' : 'Next'} onPress={() => (last ? done() : setI((x) => x + 1))} />
          </View>
        </View>
      }
    >
      <View style={styles.headRow}>
        <AppText variant="display" style={[styles.title, styles.flex]}>
          Your loop, in four taps
        </AppText>
        <Pressable accessibilityRole="button" onPress={done} style={styles.skip}>
          <AppText color="basil" style={styles.bold}>
            Skip
          </AppText>
        </Pressable>
      </View>
      <AppText color="muted">Tap a step to explore it.</AppText>

      <View
        style={styles.progress}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 1, max: STEPS.length, now: i + 1 }}
      >
        {STEPS.map((s, n) => (
          <View key={s.tab} style={[styles.bar, { backgroundColor: n <= i ? colors.basil : colors.border }]} />
        ))}
      </View>

      <ChipRow>
        {STEPS.map((s, n) => (
          <Chip key={s.tab} label={s.tab} selected={n === i} onPress={() => setI(n)} />
        ))}
      </ChipRow>

      <View style={styles.card}>
        <AppText color="basil" style={styles.kicker}>
          {i + 1} · {step.tab.toUpperCase()}
        </AppText>
        <AppText variant="heading" style={styles.cardTitle}>
          {step.title}
        </AppText>
        <AppText color="muted" style={styles.body}>
          {step.body}
        </AppText>
        <View style={styles.proof}>
          <AppText style={styles.bold}>{step.proof}</AppText>
        </View>
      </View>
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bold: { fontWeight: '700' },
  headRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  title: { fontSize: 32, lineHeight: 38 },
  skip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: space.sm },
  progress: { flexDirection: 'row', gap: space.sm },
  bar: { flex: 1, height: 8, borderRadius: 4 },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.lg + 8,
    padding: space.xl,
    gap: space.md,
    minHeight: 320,
  },
  kicker: { fontWeight: '700', letterSpacing: 1 },
  cardTitle: { fontSize: 26, lineHeight: 32 },
  body: { fontSize: 17, lineHeight: 25, flexGrow: 1 },
  proof: { backgroundColor: colors.cream, borderRadius: radii.lg, padding: space.lg },
  footer: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
  backBtn: { width: 120 },
});
