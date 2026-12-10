// "Make it your fridge" (owner request 2026-12-10, decision 0020): one photo of the front of the fridge becomes the
// Home door, in its colours, with its magnets. Shown once after the first sign-in, skippable, and from Settings.
// The photo is read once by the server and never stored; only small magnet cut-outs are kept for the household.
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Icon } from '@/components/icons';
import { StepScreen } from '@/components/step-screen';
import { makeFridgeLook, skipFridgeLook } from '@/features/home/fridge-look';
import { useHousehold } from '@/features/household/household';

const done = () => (router.canGoBack() ? router.back() : router.replace('/'));

export default function FridgeLookScreen() {
  const h = useHousehold();
  const hid = h.household?.id ?? null;
  const [busy, setBusy] = useState<'reading' | 'skipping' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mock, setMock] = useState(false);

  async function use(pick: 'camera' | 'library') {
    if (!hid) return;
    setError(null);
    const perm =
      pick === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError(pick === 'camera' ? 'Camera access is off. Turn it on in Settings.' : 'Photo access is off. Turn it on in Settings.');
      return;
    }
    const opts = { mediaTypes: 'images' as const, quality: 1 };
    const res = pick === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled || !res.assets[0]) return;
    setBusy('reading');
    try {
      const r = await makeFridgeLook(hid, res.assets[0].uri);
      if (r.mock) setMock(true);
      else done();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(null);
    }
  }

  async function skip() {
    if (!hid) return done();
    setBusy('skipping');
    try {
      await skipFridgeLook(hid);
      done();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <StepScreen
      title="Make it your fridge"
      subtitle="Take one photo of the front of your fridge. We copy its colour, its doors and your magnets onto the fridge on Home."
      onBack={null}
      footer={
        mock ? (
          <Button label="Done" onPress={done} />
        ) : (
          <View style={styles.footer}>
            <Button label="Take a photo" leftIcon="camera" busy={busy === 'reading'} disabled={!!busy || !hid} onPress={() => void use('camera')} />
            <Button label="Choose a photo" variant="secondary" leftIcon="photos" disabled={!!busy || !hid} onPress={() => void use('library')} />
            <Button label="Skip for now" variant="text" busy={busy === 'skipping'} disabled={!!busy} onPress={() => void skip()} />
          </View>
        )
      }
    >
      <View style={styles.tips}>
        {[
          'Stand back so the whole door is in the photo.',
          'Good light, phone held straight.',
          'Change it any time in Settings.',
        ].map((t) => (
          <View key={t} style={styles.tip}>
            <Icon name="check" color={colors.ink} size={18} />
            <AppText variant="small" style={styles.flex}>
              {t}
            </AppText>
          </View>
        ))}
      </View>
      <View style={styles.privacy}>
        <Icon name="shield" color={colors.ink} size={18} />
        <AppText variant="small" color="muted" style={styles.flex}>
          The photo is read once and not kept. Only small cut-outs of your magnets are saved, privately, for your
          household.
        </AppText>
      </View>
      {busy === 'reading' ? (
        <View style={styles.reading}>
          <ActivityIndicator color={colors.ink} />
          <AppText variant="small">Looking at your fridge…</AppText>
        </View>
      ) : null}
      {mock ? (
        <AppText variant="small" color="muted">
          This is a sample fridge: the AI is not switched on yet. Your door now shows the sample.
        </AppText>
      ) : null}
      {error ? (
        <AppText variant="small" color="danger" accessibilityRole="alert">
          {error}
        </AppText>
      ) : null}
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  footer: { gap: space.sm },
  tips: { gap: space.md, padding: space.lg, borderRadius: radii.lg, backgroundColor: colors.surface },
  tip: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
  privacy: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  reading: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
});
