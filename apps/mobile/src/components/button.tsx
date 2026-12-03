import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps } from 'react-native';
import { colors, fonts, fontSizes, minTouchTarget, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Icon, type IconName } from '@/components/icons';

type Variant = 'primary' | 'secondary' | 'lime' | 'text' | 'danger';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  variant?: Variant;
  busy?: boolean;
  /** Shown after the label, in lime on the black button. */
  icon?: IconName;
  /** Shown before the label. */
  leftIcon?: IconName;
};

const look: Record<Variant, { bg: string; fg: string; accent: string; border?: string }> = {
  primary: { bg: colors.ink, fg: colors.onInk, accent: colors.lime },
  secondary: { bg: colors.surface, fg: colors.ink, accent: colors.ink, border: colors.border },
  lime: { bg: colors.lime, fg: colors.ink, accent: colors.ink },
  text: { bg: 'transparent', fg: colors.ink, accent: colors.ink },
  danger: { bg: 'transparent', fg: colors.danger, accent: colors.danger },
};

export function Button({ label, variant = 'primary', busy = false, disabled, icon, leftIcon, ...rest }: Props) {
  const l = look[variant];
  const filled = variant !== 'text' && variant !== 'danger';
  const off = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy }}
      disabled={off}
      style={({ pressed }) => [
        styles.base,
        filled && styles.filled,
        l.border ? { borderWidth: 1, borderColor: l.border } : null,
        { backgroundColor: l.bg, opacity: off ? 0.5 : pressed ? 0.85 : 1 },
      ]}
      {...rest}
    >
      {busy ? (
        <ActivityIndicator color={l.fg} />
      ) : (
        <View style={styles.row}>
          {leftIcon ? <Icon name={leftIcon} color={l.accent} size={20} /> : null}
          <AppText style={[styles.label, { color: l.fg }]}>{label}</AppText>
          {icon ? <Icon name={icon} color={l.accent} size={20} /> : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: minTouchTarget, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg },
  filled: { borderRadius: radii.pill },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  label: { fontFamily: fonts.bodyBold, fontSize: fontSizes.small + 1, textAlign: 'center', flexShrink: 1 },
});
