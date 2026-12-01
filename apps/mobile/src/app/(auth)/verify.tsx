// New screen (not in the prototype): built in the existing style, owner to review in the PR.
import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { StepScreen } from '@/components/step-screen';
import { TextField } from '@/components/text-field';
import { sendSignInCode, verifySignInCode } from '@/lib/auth';

const RESEND_SECONDS = 60;

export default function Verify() {
  const { email = '' } = useLocalSearchParams<{ email: string }>();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(RESEND_SECONDS);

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
  }

  async function resend() {
    setInfo(null);
    setError(null);
    const r = await sendSignInCode(email);
    if (r.ok) {
      setWait(RESEND_SECONDS);
      setInfo('A new code is on its way.');
    } else setError(r.message);
  }

  return (
    <StepScreen
      title="Check your email"
      subtitle={`We sent a sign-in code to ${email}.`}
      footer={
        <>
          <Button label="Sign in" onPress={() => verify()} busy={busy} />
          <Button
            label={wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}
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
        error={error}
        autoFocus
      />
      {info ? <AppText color="basil">{info}</AppText> : null}
      <AppText variant="caption" color="muted">
        If the email has a sign-in link instead, open it on this phone and the app will sign you in. Not there? Check
        your spam folder.
      </AppText>
    </StepScreen>
  );
}
