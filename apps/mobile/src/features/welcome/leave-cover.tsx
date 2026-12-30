// Leaving and coming back (owner request 2026-12-23: animation "from opening till closing the app"). Phones do not let
// an app animate after it is closed, so this is the part an app can do: when it goes to the background Bao
// falls asleep over a turquoise page, and on the way back he wakes, waves and the page fades to where you were.
// Nothing waits for it: taps go straight through. A quick trip away only gets the fade. Fades only, so it is the
// same under Reduce Motion. Not used on paired fridge screens, which stay on all day.
import { useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { colors } from '@fresh/ui';
import { BaoClip } from '@/components/bao-clip';
import { Panda } from '@/features/welcome/panda';
import { EASE_OUT } from '@/lib/motion';

const LONG_AWAY_MS = 10_000;
const WAVE_MS = 350;
const FADE_MS = 260;

export function LeaveCover() {
  const [cover, setCover] = useState<'off' | 'asleep' | 'awake'>('off');
  const opacity = useSharedValue(0);
  const leftAt = useRef(0);

  useEffect(() => {
    const off = () => setCover('off');
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        leftAt.current = Date.now();
        opacity.set(1);
        setCover('asleep');
      } else if (state === 'active' && leftAt.current) {
        const long = Date.now() - leftAt.current > LONG_AWAY_MS;
        leftAt.current = 0;
        setCover('awake');
        opacity.set(
          withDelay(
            long ? WAVE_MS : 0,
            withTiming(0, { duration: FADE_MS, easing: EASE_OUT, reduceMotion: ReduceMotion.Never }, (done) => {
              if (done) scheduleOnRN(off);
            }),
            ReduceMotion.Never,
          ),
        );
      }
    });
    return () => sub.remove();
  }, [opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  if (cover === 'off') return null;
  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.cover, style]}
      pointerEvents="none"
      aria-hidden
      importantForAccessibility="no-hide-descendants"
    >
      {cover === 'asleep' ? <BaoClip clip="sleeping" width={200} /> : <Panda pose="wave" size={200} />}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: { backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', zIndex: 9 },
});
