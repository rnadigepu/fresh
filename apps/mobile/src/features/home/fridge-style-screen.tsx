// The "Your fridge" screen, shared by sign-up (step 4) and Settings (decision 0022). It loads the household's current
// fridge so a second person joining, or a change in Settings, starts from what is there.
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { colors, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Tag } from '@/components/bento';
import { Button } from '@/components/button';
import { StepScreen } from '@/components/step-screen';
import { loadFridgeLook, saveFridgeStyle, useFridgeLook } from '@/features/home/fridge-look';
import { FridgeStylePicker, useFridgeChoice } from '@/features/home/fridge-style-picker';
import { useHousehold } from '@/features/household/household';

export function FridgeStyleScreen({ step, onDone }: { step?: number; onDone: () => void }) {
  const hid = useHousehold().household?.id ?? null;
  const fl = useFridgeLook();
  const ready = !!hid && fl.householdId === hid && !fl.loading;

  useEffect(() => {
    if (hid && fl.householdId !== hid) void loadFridgeLook(hid);
  }, [hid, fl.householdId]);

  return ready ? (
    <Loaded step={step} hid={hid} onDone={onDone} />
  ) : (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.ink} />
    </View>
  );
}

function Loaded({ step, hid, onDone }: { step?: number; hid: string; onDone: () => void }) {
  const { look } = useFridgeLook();
  const [choice, setChoice] = useFridgeChoice({ style: look?.doorStyle, colour: look?.bodyColour });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await saveFridgeStyle(hid, choice.style, choice.colour);
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <StepScreen
      step={step}
      eyebrow={step ? <Tag text="Optional" pill /> : undefined}
      title="Your fridge"
      subtitle="Pick the type and colour. This is the fridge you open on Home."
      footer={
        <>
          <Button label={step ? 'Continue to tastes' : 'Save'} icon={step ? 'forward' : undefined} onPress={save} busy={busy} />
          {step ? <Button label="Skip for now" variant="text" onPress={onDone} /> : null}
        </>
      }
    >
      <FridgeStylePicker value={choice} onChange={setChoice} />
      {error ? (
        <AppText variant="small" color="danger" accessibilityRole="alert">
          {error}
        </AppText>
      ) : null}
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background, padding: space.xl },
});
