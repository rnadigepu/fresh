// Step 1 (Bento design): who shares this fridge. "Your name" is asked first so others know who you are; people
// without the app (such as children) can be added too (owner decision 2026-12-01). Diets moved to step 4.
import { useState } from 'react';
import { Alert, Pressable, Share, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { formatInviteCode, normaliseDisplayName, normaliseItemName } from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, fonts, minTouchTarget, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { bento, Card, ListCard, RoundButton, rowStyle, Tag } from '@/components/bento';
import { Button } from '@/components/button';
import { Icon } from '@/components/icons';
import { StepScreen } from '@/components/step-screen';
import { TextField } from '@/components/text-field';
import { useHousehold, type Person } from '@/features/household/household';
import { allergenLabel } from '@/features/household/labels';

function profileNote(p: Person): string {
  if (!p.safetyConfirmed) return 'Allergies next';
  return p.allergies.length ? `Allergy: ${p.allergies.map((a) => allergenLabel[a]).join(', ')}` : 'Profile ready';
}

export default function HouseholdStep() {
  const h = useHousehold();
  const [name, setName] = useState(h.me?.displayName ?? h.displayName ?? '');
  const [fridge, setFridge] = useState<string | null>(null); // null until edited
  const [newPerson, setNewPerson] = useState('');
  const [adding, setAdding] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [busy, setBusy] = useState<null | 'continue' | 'invite' | 'add'>(null);

  const isOwner = !h.household || h.household.role === 'owner';
  const fridgeName = fridge ?? h.household?.name ?? '';

  /** Creates the household the first time it is needed (Continue, Invite or Add member). */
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

  const remove = (p: Person) =>
    Alert.alert(`Remove ${p.displayName}?`, 'Their allergies and preferences will be deleted.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => void h.removePerson(p.id).catch((e) => Alert.alert('Could not remove', (e as Error).message)),
      },
    ]);

  const next = () =>
    run('continue', async () => {
      if (!(await ensureHousehold())) return;
      const wanted = fridge === null ? null : normaliseItemName(fridge);
      if (isOwner && wanted && wanted !== h.household?.name) await h.renameHousehold(wanted);
      router.push('/safety');
    });

  const others = h.people.filter((p) => p.userId !== h.userId);

  return (
    <StepScreen
      step={1}
      title="Who shares this fridge?"
      subtitle="One shared fridge for everyone at home. Each person keeps their own allergy and diet profile."
      onBack={null}
      footer={<Button label="Continue to allergies" icon="forward" onPress={next} busy={busy === 'continue'} />}
    >
      <Card>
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
        {isOwner ? (
          <TextField
            label="Fridge name"
            value={fridgeName}
            onChangeText={setFridge}
            placeholder="For example Rivera home"
            maxLength={80}
          />
        ) : null}
      </Card>

      <View style={bento.between}>
        <AppText variant="mono" color="muted">{`Members (${others.length + 1})`}</AppText>
        <Pressable accessibilityRole="button" onPress={() => setAdding((a) => !a)} style={styles.link}>
          <Icon name="personAdd" color={colors.ink} size={16} />
          <AppText variant="small" style={styles.bold}>
            Add member
          </AppText>
        </Pressable>
      </View>

      {adding ? (
        <Card>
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
            For people without the app. You add their allergies next. To add someone with a phone, share the invite.
          </AppText>
          <Button label="Add" variant="secondary" onPress={addPerson} busy={busy === 'add'} />
        </Card>
      ) : null}

      <ListCard>
        <View style={rowStyle(0)}>
          <View style={[styles.avatar, { backgroundColor: colors.ink }]}>
            <AppText style={[styles.initial, { color: colors.lime }]}>
              {(h.me?.displayName || name || 'Y').charAt(0).toUpperCase()}
            </AppText>
          </View>
          <View style={bento.flex}>
            <AppText variant="title">{`${h.me?.displayName || name || 'You'} (You)`}</AppText>
            <AppText variant="mono" color="muted">
              {h.me ? profileNote(h.me) : 'Allergies next'}
            </AppText>
          </View>
          {isOwner ? <Tag text="Admin" tone="lime" pill /> : null}
        </View>
        {others.map((p) => (
          <View key={p.id} style={rowStyle(1)}>
            <View style={styles.avatar}>
              <AppText style={styles.initial}>{p.displayName.charAt(0).toUpperCase()}</AppText>
            </View>
            <View style={bento.flex}>
              <AppText variant="title">{p.displayName}</AppText>
              <AppText variant="mono" color="muted">
                {p.userId ? profileNote(p) : `No app · ${profileNote(p)}`}
              </AppText>
            </View>
            {p.userId === null ? (
              <RoundButton icon="trash" label={`Remove ${p.displayName}`} tone="tile" onPress={() => remove(p)} />
            ) : null}
          </View>
        ))}
      </ListCard>

      {isOwner ? (
        <Pressable
          accessibilityRole="button"
          disabled={busy === 'invite'}
          onPress={invite}
          style={[styles.invite, busy === 'invite' && { opacity: 0.5 }]}
        >
          <Icon name="link" color={colors.ink} size={18} />
          <AppText variant="small" style={[styles.bold, bento.flex]}>
            Share a household invite
          </AppText>
          <AppText variant="mono" color="muted">
            Share
          </AppText>
        </Pressable>
      ) : null}

      {!h.household ? (
        <Button label="Joining someone? Enter an invite code" variant="text" onPress={() => router.push('/join')} />
      ) : null}
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  link: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: minTouchTarget },
  bold: { fontFamily: fonts.bodyBold },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: { fontFamily: fonts.bodyBold, fontSize: 15 },
  invite: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: minTouchTarget,
    paddingHorizontal: space.lg,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.tile,
  },
});
