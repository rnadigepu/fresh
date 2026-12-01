// Opened by the sign-in link in the email (fresh://auth/callback, or Expo Go during development).
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { colors, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { completeSignInFromLink } from '@/lib/auth';

export default function AuthCallback() {
  const url = Linking.useLinkingURL();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!url) return;
    completeSignInFromLink(url).then((r) => {
      if (r.ok) router.replace('/');
      else setError(r.message);
    });
  }, [url]);

  return (
    <View style={styles.center}>
      {error ? (
        <>
          <AppText style={styles.text}>{error}</AppText>
          <Button label="Back to sign in" variant="secondary" onPress={() => router.replace('/sign-in')} />
        </>
      ) : (
        <>
          <ActivityIndicator color={colors.basil} />
          <AppText color="muted">Signing you in…</AppText>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.lg,
    padding: space.xl,
    backgroundColor: colors.cream,
  },
  text: { textAlign: 'center' },
});
