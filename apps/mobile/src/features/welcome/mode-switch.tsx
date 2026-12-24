// "Log in | Sign up" pill on the sign-in screen (decision 0028). Both use the same email code, so the switch only
// changes the words; it is there so people who came to sign up feel they are in the right place. The dark thumb
// slides under the chosen side (220 ms ease-out; Reduce Motion jumps). Read out as two tabs.
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors, minTouchTarget, radii } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { EASE_OUT, tapHaptic, useReducedMotion } from '@/lib/motion';

export type SignInMode = 'login' | 'signup';

const OPTIONS: { mode: SignInMode; label: string }[] = [
  { mode: 'login', label: 'Log in' },
  { mode: 'signup', label: 'Sign up' },
];
const INSET = 4;

export function ModeSwitch({ mode, onChange }: { mode: SignInMode; onChange: (m: SignInMode) => void }) {
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const half = Math.max(0, (width - INSET * 2) / 2);
  const x = useSharedValue(0);

  useEffect(() => {
    const to = mode === 'signup' ? half : 0;
    x.set(reduced ? to : withTiming(to, { duration: 220, easing: EASE_OUT }));
  }, [half, mode, reduced, x]);

  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

  return (
    <View style={styles.track} accessibilityRole="tablist" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {half > 0 ? <Animated.View style={[styles.thumb, { width: half }, thumb]} /> : null}
      {OPTIONS.map((o) => {
        const selected = o.mode === mode;
        return (
          <Pressable
            key={o.mode}
            style={styles.option}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => {
              if (selected) return;
              tapHaptic();
              onChange(o.mode);
            }}
          >
            <AppText variant="section" color={selected ? 'onInk' : 'ink'}>
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    padding: INSET,
  },
  thumb: {
    position: 'absolute',
    top: INSET,
    bottom: INSET,
    left: INSET,
    backgroundColor: colors.ink,
    borderRadius: radii.pill,
  },
  option: { flex: 1, minHeight: minTouchTarget, alignItems: 'center', justifyContent: 'center' },
});
