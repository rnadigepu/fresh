// New screen (not in the prototype): built in the existing style, owner to review in the PR.
import { useState } from 'react';
import { router } from 'expo-router';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { StepScreen } from '@/components/step-screen';
import { TextField } from '@/components/text-field';
import { isValidEmail, sendSignInCode } from '@/lib/auth';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function send() {
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    setBusy(true);
    setError(null);
    const r = await sendSignInCode(email);
    setBusy(false);
    if (!r.ok) setError(r.message);
    else router.push({ pathname: '/verify', params: { email: email.trim().toLowerCase() } });
  }

  return (
    <StepScreen
      title="Sign in with your email"
      subtitle="We will email you a code. No password to remember."
      footer={<Button label="Email me a code" onPress={send} busy={busy} />}
    >
      <TextField
        label="Email"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          setError(null);
        }}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={send}
        error={error}
        autoFocus
      />
      <AppText variant="caption" color="muted">
        New here? The same code creates your account.
      </AppText>
    </StepScreen>
  );
}
