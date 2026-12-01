// Step 2 (design 03): allergies and foods to avoid, REQUIRED for every person the user answers for.
// Used by sign-up and by Settings ("Edit allergies"). The required/None rules come from @fresh/domain.
import { useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import {
  ALLERGENS,
  normaliseAvoidedFoods,
  toggleAllergy,
  validateSafetyAnswers,
  type Allergen,
  type SafetyProblem,
} from '@fresh/domain';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Chip, ChipRow } from '@/components/chip';
import { StepScreen } from '@/components/step-screen';
import { TextField } from '@/components/text-field';
import { useHousehold, type Person } from '@/features/household/household';
import { allergenLabel, suggestedAvoidedFoods } from '@/features/household/labels';

type Draft = { allergies: Allergen[]; noAllergies: boolean; avoidedFoods: string[]; nothingToAvoid: boolean };

function draftFor(p: Person): Draft {
  // A person who already answered with empty lists chose "None" / "Nothing to avoid".
  return {
    allergies: p.allergies,
    noAllergies: p.safetyConfirmed && p.allergies.length === 0,
    avoidedFoods: p.avoidedFoods,
    nothingToAvoid: p.safetyConfirmed && p.avoidedFoods.length === 0,
  };
}

const problemText: Partial<Record<SafetyProblem, string>> = {
  allergies_unanswered: 'Choose any allergies, or None.',
  avoided_unanswered: 'Add foods to avoid, or choose Nothing to avoid.',
  too_many_avoided: 'Please keep it to 30 foods or fewer.',
};

type Props = { step?: number; people: Person[]; onDone: () => void; doneLabel?: string };

export function SafetyFlow({ step, people, onDone, doneLabel = 'Continue' }: Props) {
  const h = useHousehold();
  const firstOpen = people.find((p) => !p.safetyConfirmed) ?? people[0];
  const [currentId, setCurrentId] = useState(firstOpen?.id);
  const current = people.find((p) => p.id === currentId) ?? people[0];
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(people.map((p) => [p.id, draftFor(p)])),
  );
  const [food, setFood] = useState('');
  const [problems, setProblems] = useState<SafetyProblem[]>([]);
  const [busy, setBusy] = useState(false);

  const d = current ? (drafts[current.id] ?? draftFor(current)) : null;
  const shownFoods = useMemo(
    () => normaliseAvoidedFoods([...suggestedAvoidedFoods, ...(d?.avoidedFoods ?? [])]),
    [d?.avoidedFoods],
  );
  if (!current || !d) return null;

  const set = (next: Partial<Draft>) => {
    setDrafts((all) => ({ ...all, [current.id]: { ...d, ...next } }));
    setProblems([]);
  };
  const toggleFood = (f: string) => {
    const has = d.avoidedFoods.some((x) => x.toLowerCase() === f.toLowerCase());
    set({
      avoidedFoods: has ? d.avoidedFoods.filter((x) => x.toLowerCase() !== f.toLowerCase()) : [...d.avoidedFoods, f],
      nothingToAvoid: false,
    });
  };
  const addFood = () => {
    const added = normaliseAvoidedFoods([...d.avoidedFoods, food]);
    set({ avoidedFoods: added, nothingToAvoid: false });
    setFood('');
  };

  async function save() {
    const pending = food.trim() ? normaliseAvoidedFoods([...d!.avoidedFoods, food]) : d!.avoidedFoods;
    const answers = { ...d!, avoidedFoods: pending, nothingToAvoid: pending.length ? false : d!.nothingToAvoid };
    const found = validateSafetyAnswers(answers);
    if (found.length) {
      setProblems(found);
      return;
    }
    setBusy(true);
    try {
      await h.saveSafety(current!.id, answers.allergies, answers.avoidedFoods);
      setFood('');
      const nextOpen = people.find((p) => p.id !== current!.id && !p.safetyConfirmed);
      if (nextOpen) setCurrentId(nextOpen.id);
      else onDone();
    } catch (e) {
      Alert.alert('Could not save', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const isMe = current.userId === h.userId;
  const who = isMe ? 'you' : current.displayName;

  return (
    <StepScreen
      step={step}
      title="Keep everyone safe"
      subtitle="We will never suggest recipes with these. Choose at least one option in each section."
      footer={<Button label={doneLabel} onPress={save} busy={busy} />}
    >
      {people.length > 1 ? (
        <ChipRow>
          {people.map((p) => (
            <Chip
              key={p.id}
              label={`${p.userId === h.userId ? 'You' : p.displayName}${p.safetyConfirmed ? ' ✓' : ''}`}
              selected={p.id === current.id}
              onPress={() => setCurrentId(p.id)}
            />
          ))}
        </ChipRow>
      ) : null}

      <SectionTitle title={isMe ? 'Allergies' : `Allergies for ${who}`} />
      <ChipRow>
        <Chip label="None" tone="tomato" selected={d.noAllergies} onPress={() => set(toggleAllergy(d, 'none'))} />
        {ALLERGENS.map((a) => (
          <Chip
            key={a}
            label={allergenLabel[a]}
            tone="tomato"
            selected={d.allergies.includes(a)}
            onPress={() => set(toggleAllergy(d, a))}
          />
        ))}
      </ChipRow>
      {problems.includes('allergies_unanswered') ? <Problem text={problemText.allergies_unanswered!} /> : null}

      <SectionTitle title={isMe ? 'Foods to avoid' : `Foods to avoid for ${who}`} />
      <TextField
        value={food}
        onChangeText={setFood}
        placeholder="Add a food, for example olives"
        returnKeyType="done"
        onSubmitEditing={addFood}
        maxLength={40}
      />
      <ChipRow>
        <Chip
          label="Nothing to avoid"
          tone="tomato"
          selected={d.nothingToAvoid}
          onPress={() => set({ nothingToAvoid: !d.nothingToAvoid, avoidedFoods: [] })}
        />
        {shownFoods.map((f) => (
          <Chip
            key={f}
            label={f}
            tone="tomato"
            selected={d.avoidedFoods.some((x) => x.toLowerCase() === f.toLowerCase())}
            onPress={() => toggleFood(f)}
          />
        ))}
      </ChipRow>
      {problems
        .filter((p) => p !== 'allergies_unanswered')
        .map((p) => (problemText[p] ? <Problem key={p} text={problemText[p]!} /> : null))}

      <View style={styles.labels}>
        <AppText variant="caption" color="ink">
          Always check food labels too. Recipe suggestions cannot know every ingredient in a packaged product.
        </AppText>
      </View>
    </StepScreen>
  );
}

function SectionTitle({ title }: { title: string }) {
  return (
    <View style={styles.section}>
      <AppText variant="title" style={styles.sectionTitle}>
        {title}
      </AppText>
      <AppText variant="caption" color="tomato" style={styles.badge}>
        Required
      </AppText>
    </View>
  );
}

function Problem({ text }: { text: string }) {
  return (
    <AppText variant="caption" color="tomato" accessibilityLiveRegion="polite">
      {text}
    </AppText>
  );
}

const styles = StyleSheet.create({
  section: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.sm },
  sectionTitle: { fontSize: 18 },
  badge: {
    backgroundColor: colors.alertTint,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    borderRadius: radii.pill,
    overflow: 'hidden',
    fontWeight: '700',
  },
  labels: { backgroundColor: colors.warnTint, padding: space.md, borderRadius: radii.md },
});
