// Small moving pieces shared by the screens (owner request 2026-12-23). All of them keep to lib/motion.ts: short,
// ease-out, and only fades under Reduce Motion.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  LinearTransition,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Card, ListCard, rowStyle } from '@/components/bento';
import { Panda, type PandaPose } from '@/features/welcome/panda';
import { EASE_OUT, STAGGER_MS, useReducedMotion } from '@/lib/motion';

/**
 * Fades in once, from a little to the side, below or smaller. Plain values rather than `entering`: on the web that
 * lifts the view out of the page while it plays, so a list or row could collapse onto itself. Reduce Motion: fade only.
 */
export function Arrive({
  delay = 0,
  ms = 220,
  x = 0,
  y = 0,
  scale = 1,
  style,
  children,
}: {
  delay?: number;
  ms?: number;
  x?: number;
  y?: number;
  scale?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const shown = useSharedValue(0);
  const [first] = useState({ delay, ms }); // a row that later changes place does not arrive again
  useEffect(() => {
    shown.set(
      withDelay(
        first.delay,
        withTiming(1, { duration: first.ms, easing: EASE_OUT, reduceMotion: ReduceMotion.Never }),
        ReduceMotion.Never,
      ),
    );
  }, [shown, first]);
  const arrive = useAnimatedStyle(() => {
    const left = reduced ? 0 : 1 - shown.get();
    return {
      opacity: shown.get(),
      transform: [{ translateX: left * x }, { translateY: left * y }, { scale: 1 - left * (1 - scale) }],
    };
  });
  return <Animated.View style={[style, arrive]}>{children}</Animated.View>;
}

// Rows glide to a new place on phones only; the web preview has the same collapsing problem with it.
const GLIDE = Platform.OS === 'web' ? undefined : LinearTransition.duration(220).easing(EASE_OUT);

/** Cards and rows that arrive one after another. Rows also slide to their new place when the list changes. */
export function Rise({
  index = 0,
  moves = false,
  style,
  children,
}: {
  index?: number;
  /** For list rows: glide when the order or length changes, instead of jumping. */
  moves?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  return (
    <Animated.View layout={moves && !reduced ? GLIDE : undefined}>
      <Arrive delay={Math.min(index, 6) * STAGGER_MS} y={8} style={style}>
        {children}
      </Arrive>
    </Animated.View>
  );
}

/** A chart bar that grows from the bottom. Its parent gives the room; `share` is 0 to 1. */
export function GrowBar({ share, index, style }: { share: number; index: number; style?: StyleProp<ViewStyle> }) {
  const size = useSharedValue(0);
  useEffect(() => {
    size.set(withDelay(index * 60, withTiming(share, { duration: 500, easing: EASE_OUT })));
  }, [index, share, size]);
  const grow = useAnimatedStyle(() => ({ height: `${size.get() * 100}%` }));
  return <Animated.View style={[styles.bar, style, grow]} />;
}

/** A thin bar that fills from the left and glides to each new amount. `share` is 0 to 1. */
export function FillBar({ share, ms = 300, track, fill }: { share: number; ms?: number; track: string; fill: string }) {
  const size = useSharedValue(share);
  useEffect(() => {
    size.set(withTiming(share, { duration: ms, easing: EASE_OUT }));
  }, [ms, share, size]);
  const grow = useAnimatedStyle(() => ({ width: `${size.get() * 100}%` }));
  return (
    <View style={[styles.track, { backgroundColor: track }]} aria-hidden>
      <Animated.View style={[styles.fill, { backgroundColor: fill }, grow]} />
    </View>
  );
}

/** Gives its content a small nudge, up or down, each time `value` changes. */
export function Nudge({ value, children }: { value: number; children: ReactNode }) {
  const reduced = useReducedMotion();
  const y = useSharedValue(0);
  const last = useRef(value);
  useEffect(() => {
    if (value === last.current) return;
    const up = value > last.current;
    last.current = value;
    if (reduced) return;
    y.set(withSequence(withTiming(up ? 7 : -7, { duration: 0 }), withTiming(0, { duration: 180, easing: EASE_OUT })));
  }, [reduced, value, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** Quiet grey rows while a list loads, so the page does not look empty. */
export function ListSkeleton({ rows = 5, label }: { rows?: number; label: string }) {
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.set(
      withRepeat(
        withSequence(withTiming(0.45, { duration: 700 }), withTiming(1, { duration: 700 })),
        -1,
        false,
        undefined,
        ReduceMotion.System,
      ),
    );
  }, [opacity]);
  const pulse = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label}>
      <ListCard>
        {Array.from({ length: rows }, (_, i) => (
          <View key={i} style={rowStyle(i)}>
            <Animated.View style={[styles.bone, styles.boneTile, pulse]} />
            <View style={styles.boneText}>
              <Animated.View style={[styles.bone, { width: i % 2 ? '45%' : '60%', height: 14 }, pulse]} />
              <Animated.View style={[styles.bone, { width: '30%', height: 10 }, pulse]} />
            </View>
          </View>
        ))}
      </ListCard>
    </View>
  );
}

/** Nothing here yet: the panda, what it means, and what to do next. */
export function EmptyState({
  title,
  text,
  pose = 'look',
  children,
}: {
  title: string;
  text: string;
  pose?: PandaPose;
  children?: ReactNode;
}) {
  return (
    <Rise>
      <Card>
        <View style={styles.panda}>
          <Panda pose={pose} size={132} />
        </View>
        <AppText variant="section" style={styles.center}>
          {title}
        </AppText>
        <AppText variant="small" color="muted" style={styles.center}>
          {text}
        </AppText>
        {children}
      </Card>
    </Rise>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, borderRadius: radii.sm },
  track: { height: 6, borderRadius: radii.pill, overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: radii.pill },
  bone: { backgroundColor: colors.bar, borderRadius: radii.sm },
  boneTile: { width: 44, height: 44 },
  boneText: { flex: 1, gap: space.sm },
  panda: { alignItems: 'center' },
  center: { textAlign: 'center' },
});
