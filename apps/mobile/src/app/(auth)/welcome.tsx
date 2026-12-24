// Welcome, after the welcome video (owner request 2026-12-16): the panda mascot waves at the top, then Log in and
// Sign up. Both open the same email step, since one email code covers a new or returning person; the button picks
// which side of its Log in | Sign up pill shows (decision 0028). Bubbles drift behind. The tour and Fridge Mode stay
// as quieter links.
import { useEffect } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { router } from 'expo-router';
import { appConfig } from '@fresh/config';
import { space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { bento } from '@/components/bento';
import { Button } from '@/components/button';
import { Bubbles } from '@/features/welcome/bubbles';
import { EASE_OUT, useReducedMotion } from '@/lib/motion';

const PANDA = require('../../../assets/mascot/panda-wave.png');

/** A small hello: the panda rocks twice, once, when the page opens. Still under Reduce Motion. */
function useHello() {
  const reduced = useReducedMotion();
  const tilt = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    const t = (to: number) => withTiming(to, { duration: 180, easing: EASE_OUT });
    tilt.set(withDelay(300, withSequence(t(-6), t(6), t(-6), t(6), t(0))));
  }, [reduced, tilt]);
  return useAnimatedStyle(() => ({ transform: [{ rotate: `${tilt.get()}deg` }] }));
}

export default function Welcome() {
  const hello = useHello();
  return (
    <SafeAreaView style={bento.screen} edges={['top', 'bottom']}>
      <Bubbles />
      <ScrollView contentContainerStyle={styles.content}>
        <Animated.View style={[styles.mascot, hello]}>
          <Image
            source={PANDA}
            style={styles.panda}
            resizeMode="contain"
            accessibilityRole="image"
            accessibilityLabel="Panda waving hello"
          />
        </Animated.View>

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
  // The pose pictures are 440 x 420.
  panda: { width: 200, height: 191 },
  heads: { gap: space.sm },
  center: { textAlign: 'center' },
  actions: { gap: space.sm },
});
