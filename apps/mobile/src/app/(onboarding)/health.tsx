// Step 3 (Bento design): optional nutrition goals, replacing the health conditions step (owner decision
// 2026-12-03). SENSITIVE: stored in person_health, visible only to the person (or the owner, for people without an
// account). Not sent to the AI, so goals do not change recipes yet. Earlier condition answers stay stored.
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { HEALTH_GOALS, type HealthGoal } from '@fresh/domain';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { bento, Choice, Tag } from '@/components/bento';
import { Button } from '@/components/button';
import { Chip, ChipRow } from '@/components/chip';
import { Icon } from '@/components/icons';
import { StepScreen } from '@/components/step-screen';
import { useHousehold, type Health } from '@/features/household/household';
import { goalLabel } from '@/features/household/labels';

const none: Health = { conditions: [], goals: [], dailyCalorieGoal: null };

export default function HealthStep() {
  const h = useHousehold();
  const people = h.healthPeople;
  const [currentId, setCurrentId] = useState(people[0]?.id);
  const [drafts, setDrafts] = useState<Record<string, HealthGoal[]>>(() =>
    Object.fromEntries(people.map((p) => [p.id, (h.health[p.id] ?? none).goals])),
  );
  const [busy, setBusy] = useState(false);

  const current = people.find((p) => p.id === currentId) ?? people[0];
  const goals = current ? (drafts[current.id] ?? []) : [];
  const toggle = (g: HealthGoal) =>
    current &&
    setDrafts((all) => ({
      ...all,
      [current.id]: goals.includes(g) ? goals.filter((x) => x !== g) : [...goals, g],
    }));

  async function save() {
    setBusy(true);
    try {
      for (const p of people) {
        const had = h.health[p.id];
        const next = drafts[p.id] ?? [];
        // Only write rows that hold something, so skipping leaves no empty health record behind.
        if (had || next.length) await h.saveHealth(p.id, { ...(had ?? none), goals: next });
      }
      router.push('/your-fridge');
    } catch (e) {
      Alert.alert('Could not save', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <StepScreen
      step={3}
      eyebrow={<Tag text="Optional" pill />}
      title="Any health preferences?"
      subtitle="Keep a private note of your nutrition goals."
      footer={
        <>
          <Button label="Continue to your fridge" icon="forward" onPress={save} busy={busy} />
          <Button label="Skip for now" variant="text" onPress={() => router.push('/your-fridge')} />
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
      <View style={styles.stack}>
        {HEALTH_GOALS.map((g) => (
          <Choice
            key={g}
            label={goalLabel[g].label}
            detail={goalLabel[g].detail}
            selected={goals.includes(g)}
            onPress={() => toggle(g)}
          />
        ))}
      </View>
      <View style={styles.note}>
        <Icon name="info" color={colors.muted} size={18} />
        <AppText variant="caption" style={bento.flex}>
          Not medical advice. Only {current?.userId === h.userId ? 'you' : 'you, as the owner,'} can see these. They are
          not sent to the AI and do not change recipe ideas yet.
        </AppText>
      </View>
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space.sm },
  note: {
    flexDirection: 'row',
    gap: space.sm,
    backgroundColor: colors.tile,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: space.lg,
  },
});
