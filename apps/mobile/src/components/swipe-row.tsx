// A list row you swipe left for its actions (owner request 2026-12-31, decision 0035). The row stays under the finger.
// A short swipe rests open and shows the actions; a long swipe or a quick flick does the last one, the one at the
// edge. It carries on at the finger's speed, and can be caught and turned round until it has left. There is no
// question first, so give `onAction` an Undo. One row is open at a time. Screen readers get the same actions.
// With `hint`, the row slides a little to the left once, showing an action, then settles back: a first-time tip that
// rows can be swiped (owner request 2026-12-20). Skipped when the phone asks for reduced motion.
// React Native's PanResponder is used, as in bottom-sheet.tsx, so no extra native library is needed.
/* eslint-disable react-hooks/refs, react-hooks/purity -- the refs and the clock are read when a finger moves, not while drawing */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PanResponder, Pressable, StyleSheet, View, type PressableProps } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { colors, fonts, isFullSwipe, rubberband, swipeEnd, type ColorToken } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Icon, type IconName } from '@/components/icons';
import { EASE_OUT, tapHaptic, tickHaptic, useReducedMotion } from '@/lib/motion';

const ACTION_WIDTH = 76;
const SLOP = 10; // px sideways before it counts as a swipe, so taps and scrolling still work
const STILL_MS = 80; // a finger that rested this long before letting go was not flicking
const HINT_PX = 96;
const SETTLE = { duration: 350, dampingRatio: 1 };
const THROWN = { duration: 350, dampingRatio: 0.8 }; // a little life, only when it was flicked

export type SwipeA11y = Pick<PressableProps, 'accessibilityActions' | 'onAccessibilityAction'>;
export type SwipeAction = { key: string; label: string; icon: IconName; background: ColorToken; color: ColorToken };

type Props<K extends string> = {
  /** Left to right; a full swipe does the last one. */
  actions: readonly (SwipeAction & { key: K })[];
  /** Runs once the row has gone. Resolve false if it did not work, and the row comes back. */
  onAction: (key: K) => Promise<boolean>;
  /** Play the one-time swipe tip on this row; onHintDone runs when it has played (or was skipped). */
  hint?: boolean;
  onHintDone?: () => void;
  /** Put these on the row's touchable element: screen readers act on the focused element. */
  children: (a11y: SwipeA11y) => ReactNode;
};

let openRow: { close: () => void } | null = null;
/** Closes a row left open, such as when its list starts to scroll. */
export function closeSwipedRow() {
  openRow?.close();
}

export function SwipeRow<K extends string>({ actions, onAction, hint, onHintDone, children }: Props<K>) {
  const reduced = useReducedMotion();
  const x = useSharedValue(0);
  const width = useSharedValue(0);
  const full = useSharedValue(0); // 1 when letting go would do the last action
  const height = useSharedValue(0);
  const [leaving, setLeaving] = useState(false);
  const openWidth = actions.length * ACTION_WIDTH;
  const last = actions[actions.length - 1]?.key;

  // The gesture is built once and reads the latest callbacks, so a list refresh cannot cut off a swipe.
  const latest = useRef({ onAction, onHintDone });
  useEffect(() => {
    latest.current = { onAction, onHintDone };
  }, [onAction, onHintDone]);

  const row = useRef({
    height: 0,
    gone: false,
    rest: 0, // where it is resting or heading: 0 or -openWidth
    from: 0, // where the row was when the finger took hold
    dx: 0, // and how far the finger had already moved
    held: false, // the finger is moving it
    byMove: false, // taken hold of by a sideways drag rather than a touch
    full: false,
    movedAt: 0,
    self: { close: () => undefined as void },
  });

  const swell = useCallback(
    (on: boolean) => {
      if (row.current.full === on) return;
      row.current.full = on;
      full.set(withSpring(on ? 1 : 0, { duration: 250, dampingRatio: 1 }));
    },
    [full],
  );

  const settle = useCallback(
    (open: boolean, velocity = 0) => {
      const r = row.current;
      if (r.gone) return;
      swell(false);
      r.rest = open ? -openWidth : 0;
      if (open) openRow = r.self;
      else if (openRow === r.self) openRow = null;
      x.set(withSpring(r.rest, { ...(Math.abs(velocity) > 300 ? THROWN : SETTLE), velocity }));
    },
    [openWidth, swell, x],
  );

  const run = useCallback(
    async (key: K) => {
      const worked = await latest.current.onAction(key).catch(() => false);
      if (worked) return;
      const r = row.current;
      r.gone = false;
      height.set(
        withTiming(r.height, { duration: 200, easing: EASE_OUT }, (finished) => {
          if (finished) scheduleOnRN(setLeaving, false);
        }),
      );
      settle(false);
    },
    [height, settle],
  );

  const leave = useCallback(
    (key: K, velocity = 0) => {
      const r = row.current;
      if (r.gone) return;
      r.gone = true;
      if (openRow === r.self) openRow = null;
      tapHaptic();
      height.set(r.height);
      setLeaving(true);
      x.set(withSpring(-width.get(), { ...SETTLE, velocity: Math.min(0, velocity), overshootClamping: true }));
      height.set(
        withDelay(
          90,
          withTiming(0, { duration: 230, easing: EASE_OUT }, () => {
            scheduleOnRN(run, key);
          }),
        ),
      );
    },
    [height, run, width, x],
  );

  useEffect(() => {
    const { self } = row.current;
    self.close = () => settle(false);
    return () => {
      if (openRow === self) openRow = null;
    };
  }, [settle]);

  // The tip: wait a moment so the list has settled, slide out, hold so the label can be read, then slide back.
  const hintDone = useCallback(() => latest.current.onHintDone?.(), []);
  useEffect(() => {
    if (!hint) return;
    if (reduced) {
      hintDone();
      return;
    }
    x.set(
      withDelay(
        600,
        withSequence(
          withTiming(-HINT_PX, { duration: 320, easing: EASE_OUT }),
          withDelay(
            700,
            withSpring(0, SETTLE, (finished) => {
              if (finished) scheduleOnRN(hintDone);
            }),
          ),
        ),
      ),
    );
    return () => cancelAnimation(x);
  }, [hint, hintDone, reduced, x]);

  const pan = useMemo(() => {
    const sideways = (g: { dx: number; dy: number }) =>
      Math.abs(g.dx) > SLOP && Math.abs(g.dx) > Math.abs(g.dy) * 1.5;
    const release = (velocity: number) => {
      const r = row.current;
      if (r.gone) return;
      if (!r.held) return settle(false); // a tap on an open row closes it
      r.held = false;
      const end = swipeEnd(x.get(), velocity, width.get(), openWidth);
      if (end !== 'commit' || last === undefined) return settle(end !== 'close', velocity);
      swell(true);
      leave(last, velocity);
    };
    return PanResponder.create({
      // A touch on a row that is open or still moving takes hold of it. With another row open, it only closes that.
      onStartShouldSetPanResponderCapture: () => {
        const r = row.current;
        if (r.gone) return true;
        const other = openRow !== null && openRow !== r.self;
        if (other) closeSwipedRow();
        return other || Math.abs(x.get()) > 1;
      },
      // Only clearly sideways drags to the left, so the list still scrolls and taps still tick.
      onMoveShouldSetPanResponderCapture: (_, g) => {
        row.current.byMove = g.dx < 0 && sideways(g);
        return row.current.byMove;
      },
      onPanResponderGrant: () => {
        const r = row.current;
        if (r.gone) return;
        const now = x.get();
        const moving = Math.abs(now - r.rest) > 1;
        cancelAnimation(x);
        if (moving) x.set(now);
        Object.assign(r, { from: now, dx: 0, held: moving || r.byMove, byMove: false, movedAt: Date.now() });
      },
      onPanResponderMove: (_, g) => {
        const r = row.current;
        if (r.gone) return;
        r.movedAt = Date.now();
        if (!r.held) {
          if (!sideways(g)) return; // held by a touch: wait to see which way it goes
          r.held = true;
          r.dx = g.dx;
        }
        const to = r.from + g.dx - r.dx;
        x.set(to > 0 ? rubberband(to, width.get()) : to);
        const past = isFullSwipe(to, width.get());
        if (past !== r.full) tickHaptic();
        swell(past);
      },
      onPanResponderRelease: (_, g) => release(Date.now() - row.current.movedAt > STILL_MS ? 0 : g.vx * 1000),
      onPanResponderTerminate: () => settle(false),
      onPanResponderTerminationRequest: () => !row.current.held,
      onShouldBlockNativeResponder: () => false,
    });
  }, [last, leave, openWidth, settle, swell, width, x]);

  const front = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  const gap = useAnimatedStyle(() => ({ height: height.get() }));

  return (
    <Animated.View
      style={[styles.wrap, leaving && gap]}
      onLayout={(e) => {
        width.set(e.nativeEvent.layout.width);
        if (!row.current.gone && !leaving) row.current.height = e.nativeEvent.layout.height;
      }}
    >
      <View style={StyleSheet.absoluteFill} aria-hidden importantForAccessibility="no-hide-descendants">
        {actions.map((a, i) => (
          <Panel key={a.key} action={a} index={i} of={actions.length} x={x} width={width} full={full}>
            <Pressable focusable={false} onPress={() => leave(a.key)} style={styles.action}>
              <Icon name={a.icon} color={colors[a.color]} size={20} />
              <AppText variant="caption" color={a.color} numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.label}>
                {a.label}
              </AppText>
            </Pressable>
          </Panel>
        ))}
      </View>
      <Animated.View style={[styles.front, front]} {...pan.panHandlers}>
        {children({
          accessibilityActions: actions.map((a) => ({ name: a.key, label: a.label })),
          onAccessibilityAction: (e) => {
            const a = actions.find((one) => one.key === e.nativeEvent.actionName);
            if (a) leave(a.key);
          },
        })}
      </Animated.View>
    </Animated.View>
  );
}

/** One action's colour, as wide as the row; its left edge follows the row. On a full swipe the last covers the rest. */
function Panel({
  action,
  index,
  of,
  x,
  width,
  full,
  children,
}: {
  action: SwipeAction;
  index: number;
  of: number;
  x: SharedValue<number>;
  width: SharedValue<number>;
  full: SharedValue<number>;
  children: ReactNode;
}) {
  const isLast = index === of - 1;
  const place = useAnimatedStyle(() => {
    const share = (of - index) / of;
    const covers = isLast ? share + (1 - share) * full.get() : share;
    return { transform: [{ translateX: width.get() + Math.min(0, x.get()) * covers }] };
  });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors[action.background] }, place]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
  front: { backgroundColor: colors.surface },
  action: { width: ACTION_WIDTH, flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  label: { fontFamily: fonts.bodyBold },
});
