// Step 3 (design 04): optional health needs. SENSITIVE: stored in person_health, visible only to the person
// (or the owner, for people without an account). Not medical advice; no "safe for" claims anywhere.
import { useState } from 'react';
import { Alert, StyleSheet, Switch, View } from 'react-native';
import { router } from 'expo-router';
import { CALORIE_GOAL_PRESETS, HEALTH_CONDITIONS, type HealthCondition } from '@fresh/domain';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Chip, ChipRow } from '@/components/chip';
import { StepScreen } from '@/components/step-screen';
import { useHousehold, type Health } from '@/features/household/household';
import { conditionLabel } from '@/features/household/labels';

export default function HealthStep() {
  const h = useHousehold();
  const people = h.healthPeople;
  const [currentId, setCurrentId] = useState(people[0]?.id);
  const [drafts, setDrafts] = useState<Record<string, Health>>(() =>
    Object.fromEntries(people.map((p) => [p.id, h.health[p.id] ?? { conditions: [], dailyCalorieGoal: null }])),
  );
  const [showCalories, setShowCalories] = useState(h.showCalories);
  const [busy, setBusy] = useState(false);

  const current = people.find((p) => p.id === currentId) ?? people[0];
  const d = current ? (drafts[current.id] ?? { conditions: [], dailyCalorieGoal: null }) : null;
  const set = (next: Partial<Health>) =>
    current && d && setDrafts((all) => ({ ...all, [current.id]: { ...d, ...next } }));
  const toggle = (c: HealthCondition) =>
    d && set({ conditions: d.conditions.includes(c) ? d.conditions.filter((x) => x !== c) : [...d.conditions, c] });

  async function save() {
    setBusy(true);
    try {
      for (const p of people) {
        const draft = drafts[p.id];
        const had = h.health[p.id];
        // Only write rows that hold something, so skipping leaves no empty health record behind.
        if (draft && (had || draft.conditions.length || draft.dailyCalorieGoal)) await h.saveHealth(p.id, draft);
      }
      if (showCalories !== h.showCalories) await h.saveShowCalories(showCalories);
      router.push('/tastes');
    } catch (e) {
      Alert.alert('Could not save', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <StepScreen
      step={3}
      title="Any health needs?"
      subtitle="Optional. We use this to tailor suggestions. It is not medical advice, so always follow your doctor."
      footer={
        <>
          <Button label="Continue" onPress={save} busy={busy} />
          <Button label="Skip for now" variant="text" onPress={() => router.push('/tastes')} />
        </>
      }
    >
      {people.length > 1 ? (
        <ChipRow>
          {people.map((p) => (
            <Chip
              key={p.id}
              label={p.userId === h.userId ? 'You' : p.displayName}
              selected={p.id === current?.id}
              onPress={() => setCurrentId(p.id)}
            />
          ))}
        </ChipRow>
      ) : null}

      <View style={styles.section}>
        <AppText variant="title" style={styles.sectionTitle}>
          Conditions
        </AppText>
        <AppText variant="caption" color="basil" style={styles.badge}>
          Optional
        </AppText>
      </View>
      <ChipRow>
        {HEALTH_CONDITIONS.map((c) => (
          <Chip key={c} label={conditionLabel[c]} selected={!!d?.conditions.includes(c)} onPress={() => toggle(c)} />
        ))}
      </ChipRow>
      <AppText variant="caption" color="muted">
        Only {current?.userId === h.userId ? 'you' : 'you, as the household owner,'} can see this. Others in the
        household cannot.
      </AppText>

      <View style={styles.card}>
        <AppText variant="title">Daily calorie goal</AppText>
        <ChipRow>
          {CALORIE_GOAL_PRESETS.map((g) => (
            <Chip
              key={g}
              label={g.toLocaleString()}
              selected={d?.dailyCalorieGoal === g}
              onPress={() => set({ dailyCalorieGoal: d?.dailyCalorieGoal === g ? null : g })}
            />
          ))}
          <Chip
            label="Not sure"
            selected={d?.dailyCalorieGoal === null}
            onPress={() => set({ dailyCalorieGoal: null })}
          />
        </ChipRow>
      </View>

      <View style={[styles.card, styles.row]}>
        <View style={styles.flex}>
          <AppText variant="title">Show calories</AppText>
          <AppText color="muted">On every food and recipe, as estimates</AppText>
        </View>
        <Switch
          accessibilityLabel="Show calories"
          value={showCalories}
          onValueChange={setShowCalories}
          trackColor={{ true: colors.basil, false: colors.border }}
          thumbColor={colors.surface}
        />
      </View>
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  section: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  sectionTitle: { fontSize: 18 },
  badge: {
    backgroundColor: colors.okTint,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    borderRadius: radii.pill,
    overflow: 'hidden',
    fontWeight: '700',
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: space.lg,
    gap: space.md,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1, gap: 2 },
});
