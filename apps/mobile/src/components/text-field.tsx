import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { colors, fonts, fontSizes, minTouchTarget, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';

type Props = TextInputProps & { label?: string; error?: string | null };

export function TextField({ label, error, style, ...rest }: Props) {
  return (
    <View style={styles.wrap}>
      {label ? (
        <AppText variant="mono" color="muted">
          {label}
        </AppText>
      ) : null}
      <TextInput
        accessibilityLabel={label ?? rest.placeholder}
        placeholderTextColor={colors.muted}
        style={[styles.input, error ? styles.inputError : null, style]}
        {...rest}
      />
      {error ? (
        <AppText variant="caption" color="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  input: {
    minHeight: minTouchTarget + 4,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: space.lg,
    fontFamily: fonts.body,
    fontSize: fontSizes.body,
    color: colors.ink,
  },
  inputError: { borderColor: colors.danger },
});
