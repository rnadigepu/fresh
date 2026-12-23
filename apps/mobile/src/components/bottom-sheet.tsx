// The one bottom sheet (owner request 2026-12-23): the page dims, the sheet slides up, and it slides away again before
// it goes, so nothing pops in or out. Drag it down, tap outside or press the phone's back button to close.
// `docked` sits on the bottom edge; otherwise it floats as a card. The sheet rides above the keyboard.
// Call `sheet.current?.close(then)` to close from a button; `then` runs once it is gone, such as opening a screen.
// Reduce Motion: it fades in place. React Native's PanResponder is used, so this needs no new build.
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, type ReactNode, type Ref } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { colors, radii, space } from '@fresh/ui';
import { EASE_OUT, EASE_SHEET, useReducedMotion } from '@/lib/motion';

const OPEN_MS = 300;
const CLOSE_MS = 190;
const DIM = 0.45;
const PAST = 0.3; // share of the sheet's height that counts as "close it"
const FLICK = 0.6; // or this fast downwards (px per ms)

export type SheetHandle = { close: (then?: () => void) => void };

type Props = {
  ref?: Ref<SheetHandle>;
  onClose: () => void;
  /** Something is being saved: it cannot be closed by dragging or tapping outside. */
  locked?: boolean;
  docked?: boolean;
  children: ReactNode;
};

export function BottomSheet({ ref, onClose, locked = false, docked = false, children }: Props) {
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { height: screen } = useWindowDimensions();
  const shown = useSharedValue(0);
  const drag = useSharedValue(0);
  const height = useSharedValue(screen);
  const closing = useRef(false);
  const latest = useRef({ onClose, then: undefined as (() => void) | undefined });
  useEffect(() => {
    latest.current.onClose = onClose;
  }, [onClose]);

  useEffect(() => {
    shown.set(withTiming(1, { duration: OPEN_MS, easing: EASE_SHEET, reduceMotion: ReduceMotion.Never }));
  }, [shown]);

  const gone = useCallback(() => {
    const { onClose: done, then } = latest.current;
    done();
    then?.();
  }, []);

  const close = useCallback(
    (then?: () => void) => {
      if (closing.current) return;
      closing.current = true;
      latest.current.then = then;
      shown.set(
        withTiming(0, { duration: CLOSE_MS, easing: EASE_OUT, reduceMotion: ReduceMotion.Never }, () => {
          scheduleOnRN(gone);
        }),
      );
    },
    [gone, shown],
  );
  useImperativeHandle(ref, () => ({ close }), [close]);
  const dismiss = () => {
    if (!locked) close();
  };

  const pan = useMemo(() => {
    const back = () => drag.set(withTiming(0, { duration: 220, easing: EASE_OUT }));
    return PanResponder.create({
      // Only clearly downward drags, so buttons in the sheet still get their taps.
      onMoveShouldSetPanResponder: (_, g) =>
        !locked && g.dy > 8 && Math.abs(g.dy) > Math.abs(g.dx) * 1.5,
      onPanResponderMove: (_, g) => drag.set(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => (g.dy > height.get() * PAST || g.vy > FLICK ? close() : back()),
      onPanResponderTerminate: back,
    });
  }, [close, drag, height, locked]);

  const dim = useAnimatedStyle(() => ({
    opacity: DIM * shown.get() * (1 - Math.min(1, drag.get() / Math.max(1, height.get())) * 0.6),
  }));
  const slide = useAnimatedStyle(() =>
    reduced
      ? { opacity: shown.get(), transform: [{ translateY: drag.get() }] }
      : { opacity: 1, transform: [{ translateY: (1 - shown.get()) * (height.get() + space.xxl) + drag.get() }] },
  );

  return (
    <Modal transparent animationType="none" onRequestClose={dismiss}>
      <Animated.View style={[styles.backdrop, dim]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={dismiss} accessibilityLabel="Close" />
      </Animated.View>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.avoid, !docked && { padding: space.md, paddingBottom: Math.max(insets.bottom, space.xl) }]}
        pointerEvents="box-none"
      >
        <Animated.View
          {...pan.panHandlers}
          accessibilityViewIsModal
          onLayout={(e) => {
            height.set(e.nativeEvent.layout.height);
          }}
          style={[
            styles.sheet,
            docked ? [styles.docked, { paddingBottom: Math.max(insets.bottom, space.lg) }] : styles.floating,
            slide,
          ]}
        >
          <View style={styles.grabber} aria-hidden />
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.ink },
  avoid: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  sheet: { padding: space.xl, paddingTop: space.md },
  floating: { gap: space.sm, borderRadius: radii.xl, backgroundColor: colors.surface },
  docked: {
    gap: space.md,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    backgroundColor: colors.background,
  },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.bar },
});
