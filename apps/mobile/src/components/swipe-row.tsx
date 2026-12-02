// A list row you can swipe left to reveal a red action (owner request 2026-12-02: remove shopping items).
// A short swipe shows the button; a long swipe runs the action at once. Built on React Native's own
// PanResponder and Animated, so no extra native library is needed. Screen readers get the same action
// through accessibilityActions.
import { useMemo, useRef, type ReactNode } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import { colors, fonts } from '@fresh/ui';
import { AppText } from '@/components/app-text';

const BUTTON = 96; // width of the revealed button
const FULL = 180; // swipe further than this to run the action straight away

type Props = {
  children: ReactNode;
  actionLabel: string;
  onAction: () => void;
};

export function SwipeRow({ children, actionLabel, onAction }: Props) {
  const x = useRef(new Animated.Value(0)).current;
  const open = useRef(false);

  const settle = (to: number) => {
    open.current = to !== 0;
    Animated.spring(x, { toValue: to, useNativeDriver: true, bounciness: 0 }).start();
  };

  const pan = useMemo(
    () =>
      PanResponder.create({
        // Only take over clearly sideways drags, so the list still scrolls up and down.
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onPanResponderMove: (_, g) => {
          const base = open.current ? -BUTTON : 0;
          x.setValue(Math.min(0, base + g.dx));
        },
        onPanResponderRelease: (_, g) => {
          const end = (open.current ? -BUTTON : 0) + g.dx;
          if (end < -FULL) {
            Animated.timing(x, { toValue: -600, duration: 160, useNativeDriver: true }).start(() => onAction());
            return;
          }
          settle(end < -BUTTON / 2 ? -BUTTON : 0);
        },
        onPanResponderTerminate: () => settle(open.current ? -BUTTON : 0),
      }),
    [x, onAction],
  );

  return (
    <View
      style={styles.wrap}
      accessibilityActions={[{ name: 'remove', label: actionLabel }]}
      onAccessibilityAction={(e) => e.nativeEvent.actionName === 'remove' && onAction()}
    >
      <View style={styles.behind}>
        <Pressable accessibilityRole="button" onPress={onAction} style={styles.action}>
          <AppText style={styles.actionText}>{actionLabel}</AppText>
        </Pressable>
      </View>
      <Animated.View style={[styles.front, { transform: [{ translateX: x }] }]} {...pan.panHandlers}>
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
  behind: { ...StyleSheet.absoluteFill, flexDirection: 'row', justifyContent: 'flex-end' },
  action: { width: BUTTON, backgroundColor: colors.tomato, alignItems: 'center', justifyContent: 'center' },
  actionText: { color: colors.cream, fontFamily: fonts.bodyBold },
  front: { backgroundColor: colors.surface },
});
