// Code step. Decision 0028: drifting bubbles behind, and the panda keeps its eyes shut while the code is typed ("not
// peeking"), looks sad at a wrong code until the person types again, and happy when the code works.
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { StepScreen } from '@/components/step-screen';
import { TextField } from '@/components/text-field';
import { Bubbles } from '@/features/welcome/bubbles';
import { Panda, pandaPose } from '@/features/welcome/panda';
import { sendSignInCode, verifySignInCode } from '@/lib/auth';

// The free email service allows only a few emails per hour, so resending is slowed down on purpose.
const RESEND_SECONDS = 120;

export default function Verify() {
  const { email = '' } = useLocalSearchParams<{ email: string }>();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(RESEND_SECONDS);
  const [focused, setFocused] = useState(true); // the code box opens with the cursor in it
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function verify(value = code) {
    const digits = value.replace(/\D/g, '');
    if (digits.length < 6) {
      setError('Enter the code from the email.');
      return;
    }
    setBusy(true);
    setError(null);
    const r = await verifySignInCode(email, digits);
    setBusy(false);
    // On success the session changes and the app moves on by itself.
    if (!r.ok) setError(r.message);
    else setDone(true);
  }

  async function resend() {
    setInfo(null);
    setError(null);
    const r = await sendSignInCode(email);
    if (r.ok) {
      setWait(RESEND_SECONDS);
      setInfo('A new email is on its way. Only the newest email works.');
    } else setError(r.message);
  }

  return (
    <StepScreen
      backdrop={<Bubbles />}
      eyebrow={
        <View style={styles.top}>
          <Panda pose={pandaPose({ focus: focused ? 'code' : 'none', error: error !== null, done })} size={150} />
        </View>
      }
      title="Check your email"
      subtitle={`We sent a sign-in code to ${email}. Enter it below.`}
      footer={
        <>
          <Button label="Sign in" onPress={() => verify()} busy={busy} />
          <Button
            label={wait > 0 ? `Send a new email in ${wait}s` : 'Send a new email'}
            variant="text"
            disabled={wait > 0}
            onPress={resend}
          />
          <Button label="Use a different email" variant="text" onPress={() => router.back()} />
        </>
      }
    >
      <TextField
        label="Code"
        value={code}
        onChangeText={(t) => {
          const digits = t.replace(/\D/g, '').slice(0, 8);
          setCode(digits);
          setError(null);
        }}
        placeholder="12345678"
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={8}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        error={error}
        autoFocus
      />
      <AppText color="muted">
        Use the code in the newest email: asking for another email makes earlier codes stop working. Not there? Check
        your spam folder.
      </AppText>
      {info ? <AppText color="success">{info}</AppText> : null}
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center' },
});
