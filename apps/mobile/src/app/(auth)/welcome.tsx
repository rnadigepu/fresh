// Welcome, after the welcome video (owner request 2026-12-16): Bao waves at the top (owner's GIF, 2026-12-30), then Log in and
// Sign up. Both open the same email step, since one email code covers a new or returning person; the button picks
// which side of its Log in | Sign up pill shows (decision 0028). Bubbles drift behind. The tour and Fridge Mode stay
// as quieter links.
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { appConfig } from '@fresh/config';
import { space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { BaoClip } from '@/components/bao-clip';
import { bento } from '@/components/bento';
import { Button } from '@/components/button';
import { Bubbles } from '@/features/welcome/bubbles';

export default function Welcome() {
  return (
    <SafeAreaView style={bento.screen} edges={['top', 'bottom']}>
      <Bubbles />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.mascot}>
          <BaoClip clip="wave" width={220} />
        </View>

        <View style={styles.heads}>
          <AppText variant="display" style={styles.center}>
            {`Welcome to ${appConfig.appName}`}
          </AppText>
          <AppText variant="small" color="muted" style={styles.center}>
            Eat what you buy. Track what is in your fridge and cook what spoils first.
          </AppText>
        </View>

        <View style={styles.actions}>
          <Button label="Log in" onPress={() => router.push({ pathname: '/sign-in', params: { mode: 'login' } })} />
          <Button
            label="Sign up" variant="lime"
            icon="forward"
            onPress={() => router.push({ pathname: '/sign-in', params: { mode: 'signup' } })}
          />
          <Button label="Take interactive tour" variant="text" leftIcon="play" onPress={() => router.push('/tour')} />
          <Button
            label="Use this phone as a fridge screen"
            variant="text"
            onPress={() => router.push('/pair-screen')}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center', padding: space.xl, gap: space.xl },
  mascot: { alignItems: 'center' },
  heads: { gap: space.sm },
  center: { textAlign: 'center' },
  actions: { gap: space.sm },
});
