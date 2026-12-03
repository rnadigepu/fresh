// The warning above a dish the person searched for when it is not safe for everyone (owner decision 0015).
// It names the foods and diets involved, never who in the household they affect.
import { StyleSheet, View } from 'react-native';
import type { SearchWarning } from '@fresh/domain';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { allergenLabel, dietLabel } from '@/features/household/labels';

/** "Contains: Peanuts, Milk. Has: mushrooms. Not suitable for: Vegan. Allergen information missing: tortillas." */
export function warningLines(w: SearchWarning): string[] {
  return [
    w.allergens.length ? `Contains: ${w.allergens.map((a) => allergenLabel[a]).join(', ')}.` : null,
    w.foods.length ? `Has foods someone avoids: ${w.foods.join(', ')}.` : null,
    w.diets.length ? `Not suitable for: ${w.diets.map((d) => dietLabel[d]).join(', ')}.` : null,
    w.unknown.length ? `Allergen information missing for: ${w.unknown.join(', ')}.` : null,
  ].filter((l): l is string => l !== null);
}

export function AllergyWarning({ warning, compact = false }: { warning: SearchWarning; compact?: boolean }) {
  const lines = warningLines(warning);
  return (
    <View
      accessibilityRole="alert"
      accessibilityLabel={`Allergy warning. Not safe for everyone in your household. ${lines.join(' ')}`}
      style={[styles.box, compact && styles.compact]}
    >
      <AppText variant="title" style={styles.text}>
        Not safe for everyone in your household
      </AppText>
      {lines.map((l) => (
        <AppText key={l} variant="small" style={styles.text}>
          {l}
        </AppText>
      ))}
      {compact ? null : (
        <AppText variant="small" style={styles.text}>
          This is the recipe as it is normally made. Change it or skip it for anyone affected, and always check labels.
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.dangerTint, borderRadius: radii.md, padding: space.lg, gap: space.xs },
  compact: { borderRadius: 0 },
  text: { color: colors.danger },
});
