// Email step (decision 0028): a "Log in | Sign up" pill over drifting bubbles, and the panda watching the email box.
// Both choices send the same one-time code, since one code covers a new or returning person; the pill only changes
// the words. A bad email makes the panda sad until the person types again.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { StepScreen } from '@/components/step-screen';
import { TextField } from '@/components/text-field';
import { Bubbles } from '@/features/welcome/bubbles';
import { ModeSwitch, type SignInMode } from '@/features/welcome/mode-switch';
import { Panda, pandaPose } from '@/features/welcome/panda';
import { isValidEmail, sendSignInCode } from '@/lib/auth';

const WORDS: Record<SignInMode, { title: string; subtitle: string; note: string }> = {
  login: {
    title: 'Welcome back',
    subtitle: 'We will email you a code. No password to remember.',
    note: 'New here? The same code creates your account.',
  },
  signup: {
    title: 'Create your account',
    subtitle: 'Just your email. We will send a code to make your account.',
    note: 'Already have an account? The same code logs you in.',
  },
};

export default function SignIn() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<SignInMode>(params.mode === 'signup' ? 'signup' : 'login');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [focused, setFocused] = useState(true); // the email box opens with the cursor in it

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

  const words = WORDS[mode];
  const pose = pandaPose({ focus: focused ? 'email' : 'none', error: error !== null, done: false });

  return (
    <StepScreen
      backdrop={<Bubbles />}
      eyebrow={
        <View style={styles.top}>
          <Panda pose={pose} size={150} />
          <ModeSwitch mode={mode} onChange={setMode} />
        </View>
      }
      title={words.title}
      subtitle={words.subtitle}
      footer={<Button label="Email me a code" onPress={send} busy={busy} />}
    >
      <TextField
        label="Email"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          setError(null);
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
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
        {words.note}
      </AppText>
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center', gap: space.md },
});
