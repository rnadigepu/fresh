// The + button and its menu (owner requests 2026-12-10 and 2026-12-31, decision 0036). One panel grows out of the +
// while the + turns into a cross, and goes back into it. It opens as soon as the + is touched; tap a choice, or keep
// the finger down, slide up and let go on one. Pressing the cross turns it round at any point, even halfway.
// Reduce Motion: it fades in place.
// It is drawn in the page, not in a Modal: a Modal opens a new window, which would cut off the finger on the +.
import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { BackHandler, PanResponder, Platform, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  FadeIn,
  ReduceMotion,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { colors, dockHeight, dockShadow, fonts, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Icon, type IconName } from '@/components/icons';
import { PressScale } from '@/components/press-scale';
import { EASE_OUT, tapHaptic, tickHaptic, useReducedMotion } from '@/lib/motion';

export type QuickAction = { label: string; icon: IconName; go: () => void };

const OPEN = { duration: 360, dampingRatio: 1, reduceMotion: ReduceMotion.Never };
const CLOSE = { duration: 280, dampingRatio: 1, reduceMotion: ReduceMotion.Never };
const FADE = { duration: 150, easing: EASE_OUT, reduceMotion: ReduceMotion.Never };
const DIM = 0.22;
const SLIDE = 10; // px before a press on the + becomes a slide onto the menu
const GONE = 0.04; // small enough that the panel can go

export function QuickActions({ actions, bottom }: { actions: () => QuickAction[]; bottom: number }) {
  const reduced = useReducedMotion();
  const shown = useSharedValue(0);
  const heading = useSharedValue(0);
  // The choices while the menu is on screen, worked out as it opens. `open` is where it is heading.
  const [items, setItems] = useState<QuickAction[] | null>(null);
  const [open, setOpen] = useState(false);
  const [hot, setHot] = useState<number | null>(null);
  const [size, setSize] = useState({ width: PANEL, height: 0 });
  const live = useRef({
    open: false,
    justOpened: false, // by the press still going on, so letting go does not close it again
    hot: null as number | null,
    count: 0,
    page: 0, // height of the page, to know which row the finger is over
    panel: 0,
    chosen: null as (() => void) | null,
  });

  const heat = useCallback((i: number | null) => {
    if (live.current.hot === i) return;
    live.current.hot = i;
    setHot(i);
    if (i !== null) tickHaptic();
  }, []);

  const move = useCallback(
    (to: boolean) => {
      live.current.open = to;
      setOpen(to);
      const end = to ? 1 : 0;
      heading.set(end);
      shown.set(reduced ? withTiming(end, FADE) : withSpring(end, to ? OPEN : CLOSE));
    },
    [heading, reduced, shown],
  );

  const show = () => {
    const list = actions();
    live.current.count = list.length;
    live.current.chosen = null;
    setItems(list);
    tapHaptic();
    move(true);
  };
  const close = useCallback(
    (then?: () => void) => {
      if (!live.current.open) return;
      live.current.chosen = then ?? null;
      move(false);
    },
    [move],
  );

  // Back inside the +: take the panel away, then open what was chosen.
  const landed = () => {
    if (live.current.open) return;
    const go = live.current.chosen;
    live.current.chosen = null;
    setItems(null);
    heat(null);
    go?.();
  };
  useAnimatedReaction(
    // Both, so that a close before the menu had properly opened still counts.
    () => heading.get() === 0 && shown.get() < GONE,
    (now, before) => {
      if (now && before === false) scheduleOnRN(landed);
    },
  );

  const back = useEffectEvent(() => {
    close();
    return true;
  });
  useEffect(() => {
    if (!open || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => back());
    return () => sub.remove();
  }, [open]);

  const latest = useRef<QuickAction[] | null>(null);
  useEffect(() => {
    latest.current = items;
  }, [items]);

  // Sliding from the + (or along the panel) takes over from the press and picks the row the finger is over.
  const slide = useMemo(() => {
    const over = (y: number) => {
      const l = live.current;
      const end = l.page - bottom - dockHeight - space.md - PAD;
      const row = (l.panel - PAD * 2) / Math.max(1, l.count);
      const i = l.count - 1 - Math.floor((end - y) / Math.max(1, row));
      heat(l.panel > 0 && y <= end && i >= 0 && i < l.count ? i : null);
    };
    // eslint-disable-next-line react-hooks/refs -- the refs are read when a finger moves, not while drawing
    return PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => live.current.open && Math.hypot(g.dx, g.dy) > SLIDE,
      onPanResponderMove: (_, g) => over(g.moveY),
      onPanResponderRelease: () => {
        const l = live.current;
        l.justOpened = false;
        const pick = l.hot === null ? null : latest.current?.[l.hot];
        if (pick) close(pick.go);
      },
      onPanResponderTerminate: () => {
        live.current.justOpened = false;
        heat(null);
      },
    });
  }, [bottom, close, heat]);

  const dim = useAnimatedStyle(() => ({ opacity: DIM * shown.get() }));
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${45 * (reduced ? Math.round(shown.get()) : shown.get())}deg` }] }));
  const grow = useAnimatedStyle(() => {
    const p = shown.get();
    return reduced
      ? { opacity: p, transform: [] }
      : { opacity: Math.min(1, p * 2.5), transform: [{ scale: 0.12 + 0.88 * p }] };
  });

  return (
    <View
      style={styles.page}
      pointerEvents="box-none"
      accessibilityViewIsModal={open}
      onAccessibilityEscape={() => close()}
      onLayout={(e) => {
        live.current.page = e.nativeEvent.layout.height;
      }}
    >
      {items ? (
        <Animated.View style={[styles.backdrop, dim]} pointerEvents={open ? 'auto' : 'none'}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => close()} accessibilityLabel="Close quick actions" />
        </Animated.View>
      ) : null}
      <View style={[styles.corner, { bottom }]} pointerEvents="box-none" {...slide.panHandlers}>
        {items ? (
          <Animated.View
            pointerEvents={open ? 'auto' : 'none'}
            onLayout={(e: LayoutChangeEvent) => {
              const { width, height } = e.nativeEvent.layout;
              live.current.panel = height;
              setSize({ width, height });
            }}
            // Grows from the middle of the +, just below the panel's right corner.
            style={[
              styles.panel,
              { transformOrigin: [size.width - dockHeight / 2, size.height + space.md + dockHeight / 2, 0] },
              grow,
            ]}
          >
            <View style={styles.glass} />
            {items.map((a, i) => (
              <Pressable
                key={a.label}
                accessibilityRole="button"
                onPressIn={() => heat(i)}
                onPressOut={() => heat(null)}
                onPress={() => close(a.go)}
                style={[styles.row, hot === i && styles.hot]}
              >
                <AppText numberOfLines={1} style={styles.label}>
                  {a.label}
                </AppText>
                <View style={styles.icon}>
                  <Icon name={a.icon} color={colors.lime} size={18} />
                </View>
              </Pressable>
            ))}
          </Animated.View>
        ) : null}
        <Animated.View entering={FadeIn.duration(200)}>
          <PressScale
            accessibilityRole="button"
            accessibilityLabel={open ? 'Close quick actions' : 'Quick actions'}
            accessibilityState={{ expanded: open }}
            onPressIn={() => {
              if (live.current.open) return;
              live.current.justOpened = true;
              show();
            }}
            // Screen readers press without touching, so this opens it too.
            onPress={() => {
              if (live.current.justOpened) live.current.justOpened = false;
              else if (live.current.open) close();
              else show();
            }}
            style={styles.fab}
          >
            <Animated.View style={turn}>
              <Icon name="plus" color={colors.onInk} size={26} />
            </Animated.View>
          </PressScale>
        </Animated.View>
      </View>
    </View>
  );
}

const PANEL = 226;
const PAD = 6;
const ROW = 50;
const styles = StyleSheet.create({
  page: { ...StyleSheet.absoluteFill },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.ink },
  corner: { position: 'absolute', right: space.xl, alignItems: 'flex-end', gap: space.md },
  panel: { minWidth: PANEL, padding: PAD, borderRadius: radii.xl, boxShadow: dockShadow },
  // The page shows through a little; the words stay on top of it at full strength.
  glass: { ...StyleSheet.absoluteFill, borderRadius: radii.xl, backgroundColor: colors.surface, opacity: 0.94 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    minHeight: ROW,
    paddingLeft: space.md,
    paddingRight: 8,
    borderRadius: radii.lg,
  },
  hot: { backgroundColor: colors.lime },
  label: { fontFamily: fonts.bodyBold, fontSize: 14 },
  icon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: {
    width: dockHeight,
    height: dockHeight,
    borderRadius: dockHeight / 2,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: dockShadow,
  },
});
