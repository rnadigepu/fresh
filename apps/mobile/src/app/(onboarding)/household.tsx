// Step 1 (design 02): who are you cooking for. Adds a "Your name" field (needed so others in the household
// know who you are) and "Add person" for people without the app, such as children (owner decision 2026-12-01).
import { useState } from 'react';
import { Alert, Pressable, Share, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { DIETS, formatInviteCode, normaliseDisplayName, type Diet } from '@fresh/domain';
import { colors, fonts, minTouchTarget, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Chip, ChipRow } from '@/components/chip';
import { StepScreen } from '@/components/step-screen';
import { TextField } from '@/components/text-field';
import { useHousehold } from '@/features/household/household';
import { dietLabel } from '@/features/household/labels';
import { appConfig } from '@fresh/config';

export default function HouseholdStep() {
  const h = useHousehold();
  const [name, setName] = useState(h.me?.displayName ?? h.displayName ?? '');
  const [diets, setDiets] = useState<Diet[]>(h.me?.diets ?? []);
  const [newPerson, setNewPerson] = useState('');
  const [adding, setAdding] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [busy, setBusy] = useState<null | 'continue' | 'invite' | 'add'>(null);

  const isOwner = !h.household || h.household.role === 'owner';

  /** Creates the household the first time it is needed (Continue, Invite or Add person). */
  async function ensureHousehold(): Promise<boolean> {
    if (h.household) return true;
    const nm = normaliseDisplayName(name);
    if (!nm) {
      setNameError('Please enter your name.');
      return false;
    }
    await h.createHousehold(nm);
    return true;
  }

  async function run(kind: 'continue' | 'invite' | 'add', fn: () => Promise<void>) {
    setBusy(kind);
    try {
      await fn();
    } catch (e) {
      Alert.alert('Could not save', (e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const invite = () =>
    run('invite', async () => {
      if (!(await ensureHousehold())) return;
      const code = await h.createInvite();
      await Share.share({
        message: `Join my household on ${appConfig.appName}. Install the app, sign in, choose "Join a household" and enter this code: ${formatInviteCode(code)} (valid for 7 days, works once).`,
      });
    });

  const addPerson = () =>
    run('add', async () => {
      const nm = normaliseDisplayName(newPerson);
      if (!nm) return;
      if (!(await ensureHousehold())) return;
      await h.addPerson(nm);
      setNewPerson('');
      setAdding(false);
    });

  const next = () =>
    run('continue', async () => {
      if (!(await ensureHousehold())) return;
      await h.saveMyDiets(diets);
      router.push('/safety');
    });

  const others = h.people.filter((p) => p.userId !== h.userId);

  return (
    <StepScreen
      step={1}
      title="Who are you cooking for?"
      subtitle="Recipes will respect everyone's diet. You can invite more people any time."
      onBack={null}
      footer={<Button label="Continue" onPress={next} busy={busy === 'continue'} />}
    >
      {!h.household ? (
        <TextField
          label="Your name"
          value={name}
          onChangeText={(t) => {
            setName(t);
            setNameError(null);
          }}
          placeholder="For example Sam"
          autoComplete="name"
          textContentType="givenName"
          maxLength={60}
          error={nameError}
        />
      ) : null}

      <View style={styles.card}>
        <AppText variant="title">Household</AppText>
        <View style={styles.people}>
          <Avatar label="You" initial={(name || 'You').charAt(0).toUpperCase()} />
          {others.map((p) => (
            <Avatar
              key={p.id}
              label={p.displayName}
              initial={p.displayName.charAt(0).toUpperCase()}
              note={p.userId ? undefined : 'No app'}
            />
          ))}
          {isOwner ? <AddCircle label="Invite" onPress={invite} busy={busy === 'invite'} /> : null}
          <AddCircle label="Add person" onPress={() => setAdding((a) => !a)} />
        </View>
        {adding ? (
          <View style={styles.addRow}>
            <TextField
              value={newPerson}
              onChangeText={setNewPerson}
              placeholder="Name, for example a child"
              maxLength={60}
              returnKeyType="done"
              onSubmitEditing={addPerson}
              autoFocus
            />
            <AppText variant="caption" color="muted">
              For people without the app. You will add their allergies next.
            </AppText>
            <Button label="Add" variant="secondary" onPress={addPerson} busy={busy === 'add'} />
          </View>
        ) : null}
      </View>

      <AppText variant="title">Your diet</AppText>
      <ChipRow>
        {DIETS.map((d) => (
          <Chip
            key={d}
            label={dietLabel[d]}
            selected={diets.includes(d)}
            onPress={() => setDiets((s) => (s.includes(d) ? s.filter((x) => x !== d) : [...s, d]))}
          />
        ))}
      </ChipRow>

      <View style={styles.note}>
        <AppText variant="title" color="basil" style={styles.noteTitle}>
          Next: allergies and foods to avoid
        </AppText>
        <AppText color="basil">
          Required for safe suggestions. Everyone you invite gets their own diet and allergy profile.
        </AppText>
      </View>

      {!h.household ? (
        <Button
          label="Joining someone's household? Enter an invite code"
          variant="text"
          onPress={() => router.push('/join')}
        />
      ) : null}
    </StepScreen>
  );
}

function Avatar({ label, initial, note }: { label: string; initial: string; note?: string }) {
  return (
    <View style={styles.person} accessible accessibilityLabel={note ? `${label}, ${note}` : label}>
      <View style={styles.avatar}>
        <AppText style={styles.initial}>{initial}</AppText>
      </View>
      <AppText numberOfLines={1} style={styles.personLabel}>
        {label}
      </AppText>
      {note ? (
        <AppText variant="caption" color="muted">
          {note}
        </AppText>
      ) : null}
    </View>
  );
}

function AddCircle({ label, onPress, busy }: { label: string; onPress: () => void; busy?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={busy}
      style={styles.person}
    >
      <View style={[styles.avatar, styles.add, busy && { opacity: 0.5 }]}>
        <AppText style={styles.plus}>+</AppText>
      </View>
      <AppText color="muted" style={styles.personLabel}>
        {label}
      </AppText>
    </Pressable>
  );
}

const AV = 64;
const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: space.lg,
    gap: space.md,
  },
  people: { flexDirection: 'row', flexWrap: 'wrap', gap: space.lg },
  person: { alignItems: 'center', width: AV + 12, gap: space.xs, minHeight: minTouchTarget },
  avatar: {
    width: AV,
    height: AV,
    borderRadius: AV / 2,
    backgroundColor: colors.butter,
    alignItems: 'center',
    justifyContent: 'center',
  },
  add: { backgroundColor: 'transparent', borderWidth: 2, borderStyle: 'dashed', borderColor: colors.border },
  initial: { fontFamily: fonts.bodyBold, fontSize: 24, color: colors.ink },
  plus: { fontSize: 28, color: colors.muted },
  personLabel: { fontSize: 14, textAlign: 'center' },
  addRow: { gap: space.sm },
  note: { backgroundColor: colors.okTint, borderRadius: radii.lg, padding: space.lg, gap: space.xs },
  noteTitle: { fontSize: 17 },
});
