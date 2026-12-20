// A list row you swipe left to delete. The row follows the finger; letting go past about a third of the width,
// or with a quick flick, slides it away and closes the gap. Anything less springs back. Built on React Native's own
// PanResponder and Animated, so no extra native library is needed. Screen readers get a Delete action instead.
// With `confirm`, the row waits off to the side for the answer: yes closes the gap, no springs it back.
// With `hint`, the row slides a little to the left once, showing the red Delete, then settles back: a first-time
// tip that rows can be swiped (owner request 2026-12-20). Skipped when the phone asks for reduced motion.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, PanResponder, StyleSheet, type PressableProps } from 'react-native';
import { colors, fonts, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';

const PAST = 0.35; // share of the row's width that counts as a delete
const FLICK = 0.6; // or this fast to the left (px per ms), after a short drag
const HINT_PX = 96; // how far the tip slides the row: enough to read Delete
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

export type SwipeA11y = Pick<PressableProps, 'accessibilityActions' | 'onAccessibilityAction'>;

type Props = {
  onDelete: () => void;
  /** Ask before deleting. Resolve true to delete, false to put the row back. */
  confirm?: () => Promise<boolean>;
  /** Play the one-time swipe tip on this row; onHintDone runs when it has played (or was skipped). */
  hint?: boolean;
  onHintDone?: () => void;
  /** Put these on the row's touchable element: screen readers act on the focused element. */
  children: (a11y: SwipeA11y) => ReactNode;
};

export function SwipeRow({ onDelete, confirm, hint, onHintDone, children }: Props) {
  const [x] = useState(() => new Animated.Value(0));
  // The red is hidden at rest, so none of it shows around the edges of a still row.
  const [opacity] = useState(() => x.interpolate({ inputRange: [-16, 0], outputRange: [1, 0], extrapolate: 'clamp' }));
  const [height] = useState(() => new Animated.Value(0));
  const [closing, setClosing] = useState(false);
  const size = useRef({ width: 0, height: 0 });

  // The gesture is built once and reads the latest callback, so a list refresh cannot cut off a swipe.
  const latest = useRef({ onDelete, confirm });
  useEffect(() => {
    latest.current = { onDelete, confirm };
  }, [onDelete, confirm]);

  // The tip: wait a moment so the list has settled, slide out, hold so Delete can be read, then slide back.
  const hintDone = useRef(onHintDone);
  useEffect(() => {
    hintDone.current = onHintDone;
  }, [onHintDone]);
  useEffect(() => {
    if (!hint) return;
    let stopped = false;
    let run: Animated.CompositeAnimation | null = null;
    void AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduced) => {
        if (stopped) return;
        if (reduced) return hintDone.current?.();
        run = Animated.sequence([
          Animated.delay(600),
          Animated.timing(x, { toValue: -HINT_PX, duration: 320, easing: EASE_OUT, useNativeDriver: true }),
          Animated.delay(700),
          Animated.spring(x, { toValue: 0, useNativeDriver: true, bounciness: 6 }),
        ]);
        run.start(({ finished }) => finished && hintDone.current?.());
      });
    return () => {
      stopped = true;
      run?.stop();
    };
  }, [hint, x]);

  const pan = useMemo(() => {
    const back = () => Animated.spring(x, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start();
    const close = () => {
      height.setValue(size.current.height);
      setClosing(true);
      Animated.timing(height, { toValue: 0, duration: 160, useNativeDriver: false }).start(() =>
        latest.current.onDelete(),
      );
    };
    const away = () =>
      Animated.timing(x, { toValue: -size.current.width, duration: 160, useNativeDriver: true }).start(() => {
        const ask = latest.current.confirm;
        if (!ask) return close();
        ask().then(
          (yes) => (yes ? close() : back()),
          () => back(),
        );
      });
    return PanResponder.create({
      // Only clearly sideways drags to the left, so the list still scrolls and taps still tick.
      onMoveShouldSetPanResponderCapture: (_, g) => g.dx < -10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderGrant: () => x.stopAnimation(), // a finger takes over from the tip
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => x.setValue(Math.min(0, g.dx)),
      onPanResponderRelease: (_, g) =>
        g.dx < -size.current.width * PAST || (g.vx < -FLICK && g.dx < -40) ? away() : back(),
      onPanResponderTerminate: back,
    });
  }, [x, height]);

  return (
    <Animated.View
      style={[styles.wrap, closing && { height }]}
      onLayout={(e) => {
        if (!closing) size.current = e.nativeEvent.layout;
      }}
    >
      <Animated.View style={[styles.behind, { opacity }]} aria-hidden>
        <AppText style={styles.label}>Delete</AppText>
      </Animated.View>
      <Animated.View style={[styles.front, { transform: [{ translateX: x }] }]} {...pan.panHandlers}>
        {children({
          accessibilityActions: [{ name: 'delete', label: 'Delete' }],
          onAccessibilityAction: (e) => {
            if (e.nativeEvent.actionName !== 'delete') return;
            if (!confirm) return onDelete();
            void confirm().then((yes) => yes && onDelete());
          },
        })}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
  behind: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.danger,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingRight: space.xl,
  },
  label: { color: colors.onInk, fontFamily: fonts.bodyBold },
  front: { backgroundColor: colors.surface },
});
