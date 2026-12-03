// Route that sign-in links point at (fresh://auth/callback, or Expo Go during development).
// The link itself is completed once, at the app root (SessionProvider in src/lib/auth.ts);
// this screen only shows progress and moves on.
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { colors, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { useSession } from '@/lib/auth';

export default function AuthCallback() {
  const { session, linkPending, linkError } = useSession();

  useEffect(() => {
    if (session || (!linkPending && linkError)) router.replace('/');
  }, [session, linkPending, linkError]);

  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.success} />
      <AppText color="muted">Signing you in…</AppText>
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
    backgroundColor: colors.background,
  },
});
