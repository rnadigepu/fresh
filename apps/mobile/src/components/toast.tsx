// A short message that says something worked ("Milk updated"), then goes by itself. It never blocks a tap and never
// asks anything; errors and questions keep their own pop-ups. It may carry one button, such as Undo; it then stays
// longer, and longer still with a screen reader on, and sits at the bottom, in reach of a thumb, just above the
// floating buttons (owner request 2026-12-31). The rest drop in at the top. Call `toast(...)` from anywhere; ToastHost draws it.
// `celebrate(...)` is the bigger one, with Bao in confetti, for a moment worth it: food from a scan is saved.
import { useEffect, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp, FadeOut, FadeOutDown, FadeOutUp, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, dockHeight, dockShadow, fonts, minTouchTarget, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { BaoClip } from '@/components/bao-clip';
import { Icon, type IconName } from '@/components/icons';
import { PressScale } from '@/components/press-scale';
import { EASE_OUT, useReducedMotion } from '@/lib/motion';

const SHOW_MS = 2400;
/** With a button: time to read it and reach it. */
const ACTION_MS = 6000;
const ACTION_SCREEN_READER_MS = 20_000;
/** Long enough for Bao's confetti to play once. */
const CELEBRATE_MS = 3200;

export type ToastAction = { label: string; accessibilityLabel: string; onPress: () => void };
type Message = { id: number; text: string; icon: IconName | 'bao'; action?: ToastAction; low?: boolean };
let current: Message | null = null;
let count = 0;
const listeners = new Set<() => void>();
const set = (m: Message | null) => {
  current = m;
  listeners.forEach((l) => l());
};

/** `low` puts a message without a button at the bottom too, for the answer to one that had a button there. */
export function toast(text: string, icon: IconName = 'check', action?: ToastAction, low = !!action) {
  count += 1;
  set({ id: count, text, icon, action, low });
}

export function celebrate(text: string) {
  count += 1;
  set({ id: count, text, icon: 'bao' });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/** True while Bao celebrates, so another Bao on the page can hold still until he is done. */
export function useCelebrating(): boolean {
  const now = () => current?.icon === 'bao';
  return useSyncExternalStore(subscribe, now, now);
}

export function ToastHost() {
  const m = useSyncExternalStore(
    subscribe,
    () => current,
    () => current,
  );

  useEffect(() => {
    if (!m) return;
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(m.text);
    const hideAfter = (ms: number) =>
      setTimeout(() => {
        if (current?.id === m.id) set(null);
      }, ms);
    let t = hideAfter(m.action ? ACTION_MS : m.icon === 'bao' ? CELEBRATE_MS : SHOW_MS);
    let live = true;
    if (m.action) {
      void AccessibilityInfo.isScreenReaderEnabled().then((on) => {
        if (!on || !live) return;
        clearTimeout(t);
        t = hideAfter(ACTION_SCREEN_READER_MS);
      });
    }
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [m]);

  // Two fixed places, so a message leaves from where it came.
  return (
    <>
      <Place m={m?.low ? null : m} />
      <Place m={m?.low ? m : null} low />
    </>
  );
}

function Place({ m, low = false }: { m: Message | null; low?: boolean }) {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const at = low
    ? { bottom: Math.max(insets.bottom, space.md) + dockHeight + space.md }
    : { top: insets.top + space.sm };
  return (
    <View style={[styles.host, at]} pointerEvents={m?.action ? 'box-none' : 'none'} accessibilityLiveRegion="polite">
      {m ? (
        <Animated.View
          key={m.id}
          entering={(reduced ? FadeIn : low ? FadeInDown : FadeInUp).duration(220).easing(EASE_OUT).reduceMotion(ReduceMotion.Never)}
          exiting={(reduced ? FadeOut : low ? FadeOutDown : FadeOutUp).duration(160).reduceMotion(ReduceMotion.Never)}
          style={m.icon === 'bao' ? styles.party : styles.toast}
        >
          {m.icon === 'bao' ? (
            <BaoClip clip="celebrate" width={150} />
          ) : (
            <View style={styles.icon}>
              <Icon name={m.icon} color={colors.ink} size={16} />
            </View>
          )}
          <AppText
            variant="small"
            color={m.icon === 'bao' ? 'ink' : 'onInk'}
            style={[styles.text, m.icon === 'bao' && styles.partyText]}
            numberOfLines={m.action ? 3 : 2}
          >
            {m.text}
          </AppText>
          {m.action ? (
            <PressScale
              accessibilityRole="button"
              accessibilityLabel={m.action.accessibilityLabel}
              onPress={() => {
                // Gone at once, so a second tap cannot run it again.
                if (current?.id === m.id) set(null);
                m.action?.onPress();
              }}
              style={styles.action}
            >
              <AppText style={styles.actionLabel}>{m.action.label}</AppText>
            </PressScale>
          ) : null}
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: space.xl, right: space.xl, alignItems: 'center', zIndex: 5 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    maxWidth: 420,
    minHeight: 48,
    paddingLeft: space.sm,
    paddingRight: space.lg,
    paddingVertical: space.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.ink,
    boxShadow: dockShadow,
  },
  party: {
    alignItems: 'center',
    gap: space.xs,
    maxWidth: 420,
    padding: space.lg,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
    boxShadow: dockShadow,
  },
  partyText: { textAlign: 'center' },
  icon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lime,
  },
  text: { flexShrink: 1, fontFamily: fonts.bodyBold },
  action: { minHeight: minTouchTarget, justifyContent: 'center', paddingHorizontal: space.md },
  actionLabel: { color: colors.lime, fontFamily: fonts.bodyBold },
});
