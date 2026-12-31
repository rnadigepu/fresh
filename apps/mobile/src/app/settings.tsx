// New screen (not in the prototype): minimal Settings for Milestone 1. Household, invites, people without
// an account, editing allergies, sign out and in-app account deletion (required by Apple). Owner to review.
import { useEffect, useState } from 'react';
import { Alert, Image, Linking, Share, StyleSheet, Switch, View } from 'react-native';
import { router } from 'expo-router';
import { formatInviteCode, normaliseDisplayName } from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, minTouchTarget, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { DevicesCard } from '@/features/screen/devices-card';
import { loadFridgeLook, setWidgetHidden, useFridgeLook } from '@/features/home/fridge-look';
import { StepScreen } from '@/components/step-screen';
import { TextField } from '@/components/text-field';
import { deleteAccount, signOut } from '@/lib/auth';
import { useHousehold } from '@/features/household/household';

const BAO = require('../../assets/mascot/bao-face.png');

const WIDGET_ROWS = [
  { kind: 'eat', title: 'Eat me first', about: 'The food that goes off soonest' },
] as const;

export default function Settings() {
  const h = useHousehold();
  const [newPerson, setNewPerson] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const isOwner = h.household?.role === 'owner';
  const fridge = useFridgeLook();
  const hid = h.household?.id ?? null;
  // The widget switches show the door as saved, even when Home has not loaded it yet.
  const fridgeReady = !!hid && fridge.householdId === hid && !fridge.loading;
  useEffect(() => {
    if (hid && fridge.householdId !== hid) void loadFridgeLook(hid);
  }, [hid, fridge.householdId]);

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    try {
      await fn();
    } catch (e) {
      Alert.alert('Something went wrong', (e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const invite = () =>
    run('invite', async () => {
      const code = await h.createInvite();
      await Share.share({
        message: `Join my household on ${appConfig.appName}. Install the app, sign in, choose "Join a household" and enter this code: ${formatInviteCode(code)} (valid for 7 days, works once).`,
      });
    });

  // Adding someone sends the user back through the required allergy step for that person.
  const add = () =>
    run('add', async () => {
      const nm = normaliseDisplayName(newPerson);
      if (!nm) return;
      await h.addPerson(nm);
      setNewPerson('');
    });

  const remove = (id: string, name: string) =>
    Alert.alert(`Remove ${name}?`, 'Their allergies and preferences will be deleted.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => void run('remove', () => h.removePerson(id)) },
    ]);

  const confirmDelete = () => {
    const others = h.people.filter((p) => p.userId && p.userId !== h.userId).length;
    const detail = others
      ? `Your profile, allergies and health data are deleted. The household and its fridge stay for the others${isOwner ? ', and the next member becomes the owner' : ''}.`
      : 'You are the only member, so the household, its fridge and its history are deleted too.';
    Alert.alert('Delete your account?', `${detail} This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete account',
        style: 'destructive',
        onPress: () =>
          void run('delete', async () => {
            const r = await deleteAccount();
            if (!r.ok) throw new Error(r.message);
          }),
      },
    ]);
  };

  return (
    <StepScreen
      title="Settings"
      headerRight={
        // Bao's face from the app icon (owner request 2026-12-31): a picture only. It reaches down beside the title, so
        // it takes no extra height, and the cards slide over it when scrolling.
        <View style={styles.baoSlot} pointerEvents="none">
          <Image source={BAO} style={styles.bao} resizeMode="contain" accessibilityIgnoresInvertColors />
        </View>
      }
    >
      <View style={styles.card}>
        <AppText variant="title">{h.household?.name}</AppText>
        {h.people.map((p) => (
          <View key={p.id} style={styles.row}>
            <AppText style={styles.flex}>
              {p.userId === h.userId ? `${p.displayName} (you)` : p.displayName}
              {p.userId ? '' : '  ·  no app'}
            </AppText>
            {p.userId === null ? (
              <Button label="Remove" variant="danger" onPress={() => remove(p.id, p.displayName)} />
            ) : null}
          </View>
        ))}
        {isOwner ? (
          <Button label="Invite someone" variant="secondary" onPress={invite} busy={busy === 'invite'} />
        ) : null}
        <TextField
          value={newPerson}
          onChangeText={setNewPerson}
          placeholder="Add a person without the app"
          maxLength={60}
          onSubmitEditing={add}
          returnKeyType="done"
        />
        {newPerson.trim() ? (
          <Button label="Add person" variant="secondary" onPress={add} busy={busy === 'add'} />
        ) : null}
      </View>

      <View style={styles.card}>
        <AppText variant="title">Allergies and foods to avoid</AppText>
        <AppText color="muted">For you and anyone without the app.</AppText>
        <Button label="Edit allergies" variant="secondary" onPress={() => router.push('/edit-safety')} />
      </View>

      <View style={styles.card}>
        <AppText variant="title">Tastes</AppText>
        <AppText color="muted">
          {h.me?.tastes.cuisines.length ? `Cuisines: ${h.me.tastes.cuisines.join(', ')}` : 'No cuisines chosen yet.'}
        </AppText>
        <Button label="Change cuisines and tastes" variant="secondary" onPress={() => router.push('/edit-tastes')} />
      </View>

      <View style={styles.card}>
        <AppText variant="title">Your fridge on Home</AppText>
        <AppText color="muted">Its type and colour, and the magnets from a photo of your fridge.</AppText>
        <Button label="Change type and colour" variant="secondary" onPress={() => router.push('/fridge-style')} />
        <Button label="Retake fridge photo" variant="secondary" leftIcon="camera" onPress={() => router.push('/fridge-look')} />
      </View>

      {/* Widgets on the fridge door (decision 0025). Hidden ones come back where they were. */}
      <View style={styles.card}>
        <AppText variant="title">Fridge widgets</AppText>
        <AppText color="muted">Show or hide them on the fridge door. Hold one on the door to move it.</AppText>
        {WIDGET_ROWS.map((w) => (
          <View key={w.kind} style={styles.row}>
            <View style={styles.flex}>
              <AppText variant="title">{w.title}</AppText>
              <AppText variant="small" color="muted">
                {w.about}
              </AppText>
            </View>
            <Switch
              accessibilityLabel={`Show ${w.title}`}
              value={!(fridge.look?.widgets[w.kind].hidden ?? false)}
              disabled={!fridgeReady}
              onValueChange={(v) => {
                if (hid) void run(w.kind, () => setWidgetHidden(hid, w.kind, !v));
              }}
              trackColor={{ true: colors.success, false: colors.border }}
              thumbColor={colors.surface}
            />
          </View>
        ))}
      </View>

      <View style={[styles.card, styles.row]}>
        <View style={styles.flex}>
          <AppText variant="title">Show calories</AppText>
          <AppText variant="small" color="muted">
            Where you typed them in, as estimates
          </AppText>
        </View>
        <Switch
          accessibilityLabel="Show calories"
          value={h.showCalories}
          onValueChange={(v) => void run('calories', () => h.saveShowCalories(v))}
          trackColor={{ true: colors.success, false: colors.border }}
          thumbColor={colors.surface}
        />
      </View>

      <View style={[styles.card, styles.row]}>
        <View style={styles.flex}>
          <AppText variant="title">Add low stock to the list</AppText>
          <AppText variant="small" color="muted">
            {isOwner
              ? 'Food running low goes on the shopping list by itself'
              : 'Food running low goes on the shopping list by itself. Only the owner can change this.'}
          </AppText>
        </View>
        <Switch
          accessibilityLabel="Add low stock to the shopping list"
          value={h.autoAddLowStock}
          disabled={!isOwner || busy === 'lowstock'}
          onValueChange={(v) => void run('lowstock', () => h.saveAutoAddLowStock(v))}
          trackColor={{ true: colors.success, false: colors.border }}
          thumbColor={colors.surface}
        />
      </View>

      <DevicesCard />

      <View style={styles.card}>
        <AppText variant="title">Plan</AppText>
        <AppText color="muted">Free while we test: every feature, unlimited scans.</AppText>
        <Button label="See plans" variant="secondary" onPress={() => router.push('/paywall')} />
        <Button label="Quick tour" variant="text" onPress={() => router.push('/tour')} />
      </View>

      <View style={styles.card}>
        <AppText variant="title">Credits</AppText>
        <AppText variant="small" color="muted">
          Food pictures by Food Icon Pack (foodiconpack.com), licensed CC BY 4.0, simplified and recoloured for this
          app.
        </AppText>
        <Button
          label="Food Icon Pack licence"
          variant="text"
          onPress={() => void Linking.openURL('https://foodiconpack.com/license')}
        />
      </View>

      <View style={styles.card}>
        <Button label="Sign out" variant="text" onPress={() => void signOut()} />
        <Button label="Delete account" variant="danger" onPress={confirmDelete} busy={busy === 'delete'} />
      </View>
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  baoSlot: { width: minTouchTarget, height: minTouchTarget - 4 },
  bao: { position: 'absolute', top: 0, right: 0, width: 92, height: 92 },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: space.lg,
    gap: space.md,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  flex: { flex: 1 },
});
