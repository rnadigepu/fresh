import { StyleSheet, View, type ViewStyle } from 'react-native';
import { colors, fonts, fontSizes, minTouchTarget, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { PressScale } from '@/components/press-scale';
import { tickHaptic } from '@/lib/motion';

// Filters and single choices turn black; taste chips turn lime.
type Tone = 'ink' | 'lime';

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  tone?: Tone;
  accessibilityHint?: string;
};

export function Chip({ label, selected, onPress, tone = 'ink', accessibilityHint }: Props) {
  const on = tone === 'lime' ? { bg: colors.lime, fg: colors.ink } : { bg: colors.ink, fg: colors.onInk };
  return (
    <PressScale
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      onPress={() => {
        tickHaptic();
        onPress();
      }}
      smooth
      style={[styles.chip, selected ? { backgroundColor: on.bg, borderColor: on.bg } : styles.off]}
      pressedStyle={styles.pressed}
    >
      <AppText style={[styles.label, { color: selected ? on.fg : colors.ink }]}>{label}</AppText>
    </PressScale>
  );
}

export function ChipRow({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    minHeight: minTouchTarget - 4,
    paddingHorizontal: space.lg,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.85 },
  off: { backgroundColor: colors.surface, borderColor: colors.border },
  label: { fontFamily: fonts.bodyMedium, fontSize: fontSizes.small, lineHeight: 20 },
});
