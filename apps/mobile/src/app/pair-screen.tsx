// Set up this phone as a fridge screen (Milestone 7). Opened from Welcome on the old phone. Shows the one-time
// safety notice from BUILD_PLAN.md, then takes the 6-character code from a household member's phone.
// No email or password is ever entered on this phone.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { StepScreen } from '@/components/step-screen';
import { TextField } from '@/components/text-field';
import { signOut, useSession } from '@/lib/auth';
import { useHousehold } from '@/features/household/household';
import { pairThisPhone } from '@/features/screen/pairing';

export default function PairScreen() {
  const { session } = useSession();
  const h = useHousehold();
  const [agreed, setAgreed] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pair() {
    setBusy(true);
    setError(null);
    try {
      await pairThisPhone(code);
      await h.refresh(); // the app now opens the fridge screen
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    if (session) await signOut(); // an unpaired anonymous session is of no use
    if (router.canGoBack()) router.back();
    else router.replace('/welcome');
  }

  if (!agreed) {
    return (
      <StepScreen
        headerLabel="Fridge screen"
        title="Before you mount this phone"
        onBack={cancel}
        footer={<Button label="I understand" onPress={() => setAgreed(true)} />}
      >
        <AppText color="muted">
          This phone will show your household’s fridge all day, for anyone in the kitchen.
        </AppText>
        <View style={styles.card}>
          <Point text="Mount it on the outside of the fridge door, never inside the fridge." />
          <Point text="Use a charger with a timer or a battery-limit setting. Old batteries left charging all day can swell: check the phone now and then, and stop using it if the back bulges." />
          <Point text="Health details are never shown on the fridge screen." />
          <Point text="Old phones may not run the app well. If it is slow or crashes, it is not a good fit." />
        </View>
      </StepScreen>
    );
  }

  return (
    <StepScreen
      headerLabel="Fridge screen"
      title="Pair this phone"
      subtitle="On a phone already in your household, open Settings, then Fridge screens, then Add a fridge screen. Type the code it shows."
      onBack={cancel}
      footer={<Button label="Pair" onPress={pair} busy={busy} disabled={code.replace(/\s/g, '').length < 6} />}
    >
      <TextField
        value={code}
        onChangeText={(t) => {
          setCode(t.toUpperCase());
          setError(null);
        }}
        placeholder="ABC234"
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={7}
        returnKeyType="go"
        onSubmitEditing={pair}
        accessibilityLabel="Pairing code"
        style={styles.code}
      />
      <AppText variant="caption" color="muted">
        Codes work once and expire after 10 minutes.
      </AppText>
      {error ? (
        <AppText color="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </StepScreen>
  );
}

function Point({ text }: { text: string }) {
  return (
    <View style={styles.point}>
      <View aria-hidden style={styles.dot} />
      <AppText style={styles.flex}>{text}</AppText>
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
  point: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.danger, marginTop: 8 },
  flex: { flex: 1 },
  code: { fontSize: 32, letterSpacing: 6, textAlign: 'center' },
});
