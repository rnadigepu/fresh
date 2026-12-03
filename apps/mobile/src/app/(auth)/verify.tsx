// New screen (not in the prototype): built in the existing style, owner to review in the PR.
import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { StepScreen } from '@/components/step-screen';
import { TextField } from '@/components/text-field';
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
  const [showCode, setShowCode] = useState(false);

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
      setInfo('A new email is on its way. Only the newest email works.');
    } else setError(r.message);
  }

  return (
    <StepScreen
      title="Check your email"
      subtitle={`We sent a sign-in link to ${email}. Open the email on this phone and tap the link to sign in.`}
      footer={
        <>
          {showCode ? <Button label="Sign in" onPress={() => verify()} busy={busy} /> : null}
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
      <AppText color="muted">
        Tap the newest email only: asking for another email makes the earlier links stop working. Not there? Check your
        spam folder.
      </AppText>
      {!showCode ? (
        <Button label="Got a code instead? Enter it" variant="text" onPress={() => setShowCode(true)} />
      ) : null}
      {showCode ? (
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
      ) : null}
      {!showCode && error ? (
        <AppText variant="caption" color="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
      {info ? <AppText color="success">{info}</AppText> : null}
    </StepScreen>
  );
}
