// The panda on the welcome and sign-in screens (decision 0028). It changes pose as the person goes: it looks at the
// email box while they type, shuts its eyes while they type the code ("not peeking"), looks sad when something is
// wrong and happy when the code works. Poses are the owner's own drawings (scripts/cut-panda-poses.mjs), all drawn
// at the same size and stacked, so a change is a quick crossfade with a small hop. Decorative for screen readers:
// the words on the screen already say what is happening. Reduce Motion keeps the fades and drops the hop.
import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { EASE_OUT, useReducedMotion } from '@/lib/motion';

export type PandaPose = 'wave' | 'look' | 'blink' | 'happy' | 'surprised' | 'sad';

const IMAGES: Record<PandaPose, number> = {
  wave: require('../../../assets/mascot/panda-wave.png'),
  look: require('../../../assets/mascot/panda-look.png'),
  blink: require('../../../assets/mascot/panda-blink.png'),
  happy: require('../../../assets/mascot/panda-happy.png'),
  surprised: require('../../../assets/mascot/panda-surprised.png'),
  sad: require('../../../assets/mascot/panda-sad.png'),
};
const POSES = Object.keys(IMAGES) as PandaPose[];

/** The pose images are 440 x 420. */
const RATIO = 420 / 440;
const FADE_MS = 180;
/** An idle blink while looking at the email box: quick, now and then. */
const BLINK_FADE_MS = 70;
const BLINK_HOLD_MS = 140;
const BLINK_EVERY_MS = 3800;

export type PandaMood = {
  /** Which box has the cursor. */
  focus: 'none' | 'email' | 'code';
  /** Something went wrong (bad email, wrong code) and the person has not typed since. */
  error: boolean;
  /** The code worked. */
  done: boolean;
};

/** Which pose fits the moment. Done and error win over where the cursor is. */
export function pandaPose(m: PandaMood): PandaPose {
  if (m.done) return 'happy';
  if (m.error) return 'sad';
  if (m.focus === 'code') return 'blink';
  if (m.focus === 'email') return 'look';
  return 'wave';
}

function Layer({ pose, shown, fast }: { pose: PandaPose; shown: boolean; fast: boolean }) {
  const opacity = useSharedValue(shown ? 1 : 0);
  useEffect(() => {
    opacity.set(withTiming(shown ? 1 : 0, { duration: fast ? BLINK_FADE_MS : FADE_MS, easing: EASE_OUT }));
  }, [fast, opacity, shown]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Image source={IMAGES[pose]} style={styles.image} resizeMode="contain" />
    </Animated.View>
  );
}

export function Panda({ pose, size }: { pose: PandaPose; size: number }) {
  const reduced = useReducedMotion();
  const [blinking, setBlinking] = useState(false);
  const hop = useSharedValue(0);

  // Now and then a blink while it watches the email box.
  useEffect(() => {
    if (pose !== 'look') return;
    let hold: ReturnType<typeof setTimeout> | undefined;
    const every = setInterval(() => {
      setBlinking(true);
      hold = setTimeout(() => setBlinking(false), BLINK_HOLD_MS);
    }, BLINK_EVERY_MS);
    return () => {
      clearInterval(every);
      if (hold) clearTimeout(hold);
      setBlinking(false);
    };
  }, [pose]);

  // A small hop on each new pose.
  useEffect(() => {
    if (reduced) return;
    hop.set(
      withSequence(
        withTiming(-6, { duration: 110, easing: EASE_OUT }),
        withTiming(0, { duration: 160, easing: EASE_OUT }),
      ),
    );
  }, [hop, pose, reduced]);

  const hopStyle = useAnimatedStyle(() => ({ transform: [{ translateY: hop.get() }] }));
  const showing = blinking && pose === 'look' ? 'blink' : pose;

  return (
    <View
      style={{ width: size, height: size * RATIO }}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <Animated.View style={[StyleSheet.absoluteFill, hopStyle]}>
        {POSES.map((p) => (
          <Layer key={p} pose={p} shown={p === showing} fast={pose === 'look' && (p === 'blink' || p === 'look')} />
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  image: { width: '100%', height: '100%' },
});
