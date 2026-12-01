import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { colors, fonts, fontSizes, minTouchTarget, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';

// Selected allergy and avoid chips use tomato (a warning); diet, health and taste chips use basil.
type Tone = 'basil' | 'tomato';

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  tone?: Tone;
  accessibilityHint?: string;
};

export function Chip({ label, selected, onPress, tone = 'basil', accessibilityHint }: Props) {
  const on = tone === 'tomato' ? colors.tomato : colors.basil;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected ? { backgroundColor: on, borderColor: on } : styles.off,
        pressed && { opacity: 0.85 },
      ]}
    >
      <AppText style={[styles.label, { color: selected ? colors.cream : colors.ink }, selected && styles.bold]}>
        {label}
      </AppText>
    </Pressable>
  );
}

export function ChipRow({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    minHeight: minTouchTarget,
    paddingHorizontal: space.lg + 2,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  off: { backgroundColor: colors.surface, borderColor: colors.border },
  label: { fontFamily: fonts.bodyMedium, fontSize: fontSizes.body },
  bold: { fontFamily: fonts.bodyBold },
});
