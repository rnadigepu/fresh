// A Pressable that shrinks to 0.97 while pressed (owner request 2026-12-05). The style goes on the inner animated
// view, so the scale takes the label and icons with it. `haptic` adds a light tap for main actions.
// With Reduce Motion on there is no scale; `pressedStyle` (such as a dimmer colour) still shows the press.
import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { type CSSTransitionProperties } from 'react-native-reanimated';
import { tapHaptic, usePressScale } from '@/lib/motion';

type Props = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  /** Layout of the touch area itself, such as flex in a row. */
  outerStyle?: StyleProp<ViewStyle>;
  pressedStyle?: StyleProp<ViewStyle>;
  haptic?: boolean;
  /** Fade between colours when the style changes, such as a chip being picked. */
  smooth?: boolean;
  children: ReactNode;
};

const SMOOTH: CSSTransitionProperties = {
  transitionProperty: ['backgroundColor', 'borderColor'],
  transitionDuration: 160,
  transitionTimingFunction: 'ease-out',
};

export function PressScale({
  style,
  outerStyle,
  pressedStyle,
  haptic,
  smooth,
  onPress,
  onPressIn,
  onPressOut,
  children,
  ...rest
}: Props) {
  const { pressStyle, pressHandlers } = usePressScale();
  return (
    <Pressable
      {...rest}
      style={outerStyle}
      onPressIn={(e) => {
        pressHandlers.onPressIn();
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        pressHandlers.onPressOut();
        onPressOut?.(e);
      }}
      onPress={
        onPress
          ? (e) => {
              if (haptic) tapHaptic();
              onPress(e);
            }
          : undefined
      }
    >
      {({ pressed }) => (
        <Animated.View style={[smooth && SMOOTH, style, pressed && pressedStyle, pressStyle]}>{children}</Animated.View>
      )}
    </Pressable>
  );
}
