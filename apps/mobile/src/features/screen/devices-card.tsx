// Settings > Fridge screens (Milestone 7): make a pairing code for an old phone, see paired screens and when
// they were last online, and (owner only) remove them.
import { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { useHousehold } from '@/features/household/household';
import { createPairingCode, listDevices, removeDevice, type Device } from '@/features/screen/pairing';

function seen(d: Device): string {
  if (!d.pairedAt) return 'Waiting to pair';
  if (!d.lastSeenAt) return 'Paired';
  const mins = Math.round((Date.now() - Date.parse(d.lastSeenAt)) / 60_000);
  if (mins < 10) return 'Online';
  if (mins < 120) return `Last seen ${mins} min ago`;
  return `Last seen ${new Date(d.lastSeenAt).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}`;
}

export function DevicesCard() {
  const h = useHousehold();
  const householdId = h.household?.id ?? null;
  const isOwner = h.household?.role === 'owner';
  const [devices, setDevices] = useState<Device[]>([]);
  const [code, setCode] = useState<{ code: string; expiresAt: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!householdId) return;
    try {
      setDevices(await listDevices(householdId));
    } catch {
      // the card simply shows no screens
    }
  }, [householdId]);

  useEffect(() => {
    let live = true;
    if (householdId)
      listDevices(householdId)
        .then((d) => live && setDevices(d))
        .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [householdId]);

  async function add() {
    if (!householdId) return;
    setBusy(true);
    try {
      setCode(await createPairingCode(householdId));
      await load();
    } catch (e) {
      Alert.alert('Could not add a fridge screen', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function remove(d: Device) {
    Alert.alert(`Remove ${d.name}?`, 'That phone stops showing your fridge straight away.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeDevice(d.id);
            if (code && !d.pairedAt) setCode(null);
            await load();
          } catch (e) {
            Alert.alert('Could not remove', (e as Error).message);
          }
        },
      },
    ]);
  }

  const paired = devices.filter((d) => d.pairedAt);
  return (
    <View style={styles.card}>
      <AppText variant="title">Fridge screens</AppText>
      <AppText color="muted">Turn an old phone into an always-on screen on your fridge door.</AppText>

      {paired.map((d) => (
        <View key={d.id} style={styles.row}>
          <View style={styles.flex}>
            <AppText style={styles.bold}>{d.name}</AppText>
            <AppText variant="caption" color="muted">
              {seen(d)}
            </AppText>
          </View>
          {isOwner ? <Button label="Remove" variant="danger" onPress={() => remove(d)} /> : null}
        </View>
      ))}

      {code ? (
        <View style={styles.codeBox} accessible accessibilityLabel={`Pairing code ${code.code.split('').join(' ')}`}>
          <AppText color="muted">On the old phone, choose “Use this phone as a fridge screen” and enter:</AppText>
          <AppText style={styles.code}>{code.code}</AppText>
          <AppText variant="caption" color="muted">
            Works once, until{' '}
            {new Date(code.expiresAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}.
          </AppText>
          <Button label="Done" variant="text" onPress={() => void load().then(() => setCode(null))} />
        </View>
      ) : (
        <Button label="Add a fridge screen" variant="secondary" onPress={add} busy={busy} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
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
  bold: { fontWeight: '700' },
  codeBox: {
    backgroundColor: colors.background,
    borderRadius: radii.lg,
    padding: space.lg,
    gap: space.sm,
    alignItems: 'center',
  },
  code: { fontSize: 40, lineHeight: 48, fontWeight: '700', letterSpacing: 8, color: colors.success },
});
