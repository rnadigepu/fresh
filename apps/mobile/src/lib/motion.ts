// Shared motion and haptics (owner request 2026-12-05: "Add all 5" animations). Everything here respects the
// phone's Reduce Motion setting: movement and scale are dropped, plain fades stay. Haptics are one per user action,
// always next to a visible change, and silent on web. Reanimated and expo-haptics are part of Expo Go, so this ships
// as an app update without a new build.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  Easing,
  FadeIn,
  FadeInDown,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

/** Strong ease-out for UI. Never ease-in: it delays the moment the person is watching. */
export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/** Sheets sliding up and down. */
export const EASE_SHEET = Easing.bezier(0.32, 0.72, 0, 1);

/** Gap between list items appearing one by one. */
export const STAGGER_MS = 60;
const PRESS_MS = 120;
const PRESSED_SCALE = 0.97;

const native = Platform.OS === 'ios' || Platform.OS === 'android';

/** A light tap, for main actions (save, confirm, add to list). */
export function tapHaptic() {
  if (native) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
}

/** A small tick, for choosing or ticking something off. */
export function tickHaptic() {
  if (native) void Haptics.selectionAsync().catch(() => undefined);
}

/** Something finished well, such as stock updated after cooking. */
export function successHaptic() {
  if (native) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
}

/** Entering animation for the i-th item of a list that appears at once: fade in, rising a little. */
export function staggerIn(index: number, reduced: boolean) {
  const delay = Math.min(index, 12) * STAGGER_MS;
  if (reduced) return FadeIn.delay(delay).duration(220).reduceMotion(ReduceMotion.Never);
  return FadeInDown.withInitialValues({ opacity: 0, transform: [{ translateY: 8 }] })
    .delay(delay)
    .duration(220)
    .easing(EASE_OUT)
    .reduceMotion(ReduceMotion.Never);
}

/**
 * Press feedback: scales to 0.97 while a finger is down. Spread `pressHandlers` on a Pressable and put
 * `pressStyle` on an Animated.View around (or as) its content. Does nothing with Reduce Motion on.
 */
export function usePressScale() {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const onPressIn = useCallback(() => {
    if (!reduced) scale.set(withTiming(PRESSED_SCALE, { duration: PRESS_MS, easing: EASE_OUT }));
  }, [reduced, scale]);
  const onPressOut = useCallback(() => {
    scale.set(withTiming(1, { duration: PRESS_MS, easing: EASE_OUT }));
  }, [scale]);
  return { pressStyle, pressHandlers: { onPressIn, onPressOut } };
}

/**
 * A number that runs from `from` to `to` once, for short counts on screens people look at now and then (savings,
 * what cooking used). Only the text changes, a few dozen times in under a second. Reduce Motion shows `to` at once.
 */
export function useCountTo(to: number, { from = 0, ms = 700, delay = 0 } = {}): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(reduced ? to : from);
  // Where the number is now, so a new target carries on from there.
  const current = useRef(reduced ? to : from);
  useEffect(() => {
    if (reduced) {
      current.current = to;
      return;
    }
    const begin = current.current;
    let frame = 0;
    let t0: number | null = null;
    const tick = (now: number) => {
      t0 ??= now;
      const p = Math.min(1, Math.max(0, (now - t0 - delay) / ms));
      // Same strong ease-out as the UI curve, on the number.
      current.current = begin + (to - begin) * (1 - Math.pow(1 - p, 3));
      setValue(current.current);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, ms, delay, reduced]);
  return reduced ? to : value;
}

export { useReducedMotion };
