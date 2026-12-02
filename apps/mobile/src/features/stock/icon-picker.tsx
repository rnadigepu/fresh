// Choose a picture for a fridge item (owner request 2026-12-02), or go back to the automatic one picked from its
// name. Shown on Update stock. Pictures: Microsoft Fluent Emoji (MIT), see apps/mobile/assets/food/LICENSE.md.
import { Pressable, StyleSheet, View } from 'react-native';
import { FOOD_ICONS, foodIconFor, type FoodIcon } from '@fresh/domain';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { IconTile } from '@/features/stock/presentation';

const label = (k: FoodIcon) => k.replace(/_/g, ' ');

export function IconPicker({
  name,
  category,
  chosen,
  onPick,
  onClose,
}: {
  name: string;
  category: string | null;
  /** The picture a person chose, or null when automatic. */
  chosen: FoodIcon | null;
  onPick: (icon: FoodIcon | null) => void;
  onClose: () => void;
}) {
  const auto = foodIconFor(name, category);
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <AppText variant="title" style={styles.flex}>
          Choose a picture
        </AppText>
        <Button label="Done" variant="text" onPress={onClose} />
      </View>
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ checked: chosen === null }}
        accessibilityLabel={`Automatic, ${label(auto)}`}
        onPress={() => onPick(null)}
        style={[styles.auto, chosen === null && styles.on]}
      >
        <IconTile icon={auto} background={colors.background} size={44} />
        <View style={styles.flex}>
          <AppText style={styles.bold}>Automatic</AppText>
          <AppText variant="caption" color="muted">
            Picked from the name. Changes if you rename it.
          </AppText>
        </View>
      </Pressable>
      <View style={styles.grid}>
        {FOOD_ICONS.map((k) => (
          <Pressable
            key={k}
            accessibilityRole="radio"
            accessibilityState={{ checked: chosen === k }}
            accessibilityLabel={label(k)}
            onPress={() => onPick(k)}
            style={[styles.cell, chosen === k && styles.on]}
          >
            <IconTile icon={k} background={colors.background} size={48} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: space.lg,
    gap: space.md,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
  bold: { fontWeight: '700' },
  auto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.sm,
    borderRadius: radii.md,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  cell: { padding: 2, borderRadius: radii.md + 2, borderWidth: 2, borderColor: 'transparent' },
  on: { borderColor: colors.success },
});
