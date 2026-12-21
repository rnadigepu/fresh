// Drifting bubbles behind the welcome and sign-in screens (decision 0028): a few soft white circles float slowly on
// the turquoise, so the first screens feel alive without asking for attention. Purely decorative: no touches, hidden
// from screen readers, and still under Reduce Motion. Only transform runs on the UI thread, so typing stays smooth.
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { colors } from '@fresh/ui';
import { useReducedMotion } from '@/lib/motion';

/** Where each bubble sits (fractions of the screen), how big it is, how far and how slowly it drifts. */
const BUBBLES = [
  { x: 0.08, y: 0.1, size: 120, dx: 18, dy: 26, ms: 11000, opacity: 0.18 },
  { x: 0.78, y: 0.06, size: 70, dx: -14, dy: 20, ms: 9000, opacity: 0.22 },
  { x: 0.62, y: 0.3, size: 160, dx: -22, dy: -18, ms: 14000, opacity: 0.12 },
  { x: -0.06, y: 0.48, size: 90, dx: 20, dy: -24, ms: 10000, opacity: 0.16 },
  { x: 0.84, y: 0.6, size: 56, dx: -12, dy: 22, ms: 8000, opacity: 0.25 },
  { x: 0.2, y: 0.78, size: 140, dx: 24, dy: -16, ms: 13000, opacity: 0.12 },
  { x: 0.7, y: 0.88, size: 44, dx: -10, dy: -20, ms: 8500, opacity: 0.22 },
] as const;

const SWAY = Easing.inOut(Easing.sin);

function Bubble({ b, t }: { b: (typeof BUBBLES)[number]; t: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: b.dx * t.get() }, { translateY: b.dy * t.get() }],
  }));
  return (
    <Animated.View
      style={[
        styles.bubble,
        {
          left: `${b.x * 100}%`,
          top: `${b.y * 100}%`,
          width: b.size,
          height: b.size,
          borderRadius: b.size / 2,
          opacity: b.opacity,
        },
        style,
      ]}
    />
  );
}

function Drifting({ b }: { b: (typeof BUBBLES)[number] }) {
  const reduced = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    // Back and forth between -1 and 1, forever, starting from the middle.
    t.set(-1);
    t.set(withRepeat(withTiming(1, { duration: b.ms, easing: SWAY }), -1, true));
  }, [b.ms, reduced, t]);
  return <Bubble b={b} t={t} />;
}

export function Bubbles() {
  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      {BUBBLES.map((b, i) => (
        <Drifting key={i} b={b} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: { position: 'absolute', backgroundColor: colors.surface },
});
