import { ActivityIndicator, Pressable, StyleSheet, type PressableProps } from 'react-native';
import { colors, fonts, fontSizes, minTouchTarget, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';

type Variant = 'primary' | 'secondary' | 'text' | 'danger';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  variant?: Variant;
  busy?: boolean;
};

const bg: Record<Variant, string> = {
  primary: colors.tomato,
  secondary: colors.basil,
  text: 'transparent',
  danger: 'transparent',
};

export function Button({ label, variant = 'primary', busy = false, disabled, ...rest }: Props) {
  const filled = variant === 'primary' || variant === 'secondary';
  const off = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy }}
      disabled={off}
      style={({ pressed }) => [
        styles.base,
        filled && styles.filled,
        { backgroundColor: bg[variant], opacity: off ? 0.5 : pressed ? 0.85 : 1 },
      ]}
      {...rest}
    >
      {busy ? (
        <ActivityIndicator color={filled ? colors.cream : colors.ink} />
      ) : (
        <AppText
          style={[styles.label, { color: filled ? colors.cream : variant === 'danger' ? colors.tomato : colors.ink }]}
        >
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: minTouchTarget, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xl },
  filled: { minHeight: 56, borderRadius: radii.pill },
  label: { fontFamily: fonts.bodyBold, fontSize: fontSizes.body + 1 },
});
