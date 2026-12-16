// "Your fridge" (owner request 2026-12-16, decision 0022): pick the fridge type and colour for the Home fridge, drawn
// in the Firefly style. Used as a sign-up step and from Settings. Saving keeps the household's photo magnets.
import { useState, type Dispatch, type SetStateAction } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { DoorStyle } from '@fresh/domain';
import { colors, fridgeArt, fridgeColours, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { DEFAULT_FRIDGE_COLOUR } from '@/features/home/fridge-door';
import { FridgeMini } from '@/features/home/fridge-mini';

/** The types offered, in the order people think of them. */
export const FRIDGE_TYPES: { style: DoorStyle; label: string }[] = [
  { style: 'single', label: 'One door' },
  { style: 'french', label: 'Two doors' },
  { style: 'side_by_side', label: 'Side by side' },
  { style: 'top_freezer', label: 'Freezer on top' },
  { style: 'bottom_freezer', label: 'Freezer at the bottom' },
  { style: 'four_top_freezer', label: '4 doors, freezers on top' },
  { style: 'four_bottom_freezer', label: '4 doors, freezers at the bottom' },
];

export type FridgeChoice = { style: DoorStyle; colour: string };

export function useFridgeChoice(initial: { style?: DoorStyle | null; colour?: string | null }) {
  return useState<FridgeChoice>({
    style: initial.style ?? 'single',
    colour: initial.colour ?? DEFAULT_FRIDGE_COLOUR,
  });
}

export function FridgeStylePicker({
  value,
  onChange,
}: {
  value: FridgeChoice;
  /** A state setter: each pick builds on the latest choice, so quick taps never undo each other. */
  onChange: Dispatch<SetStateAction<FridgeChoice>>;
}) {
  const colourName = fridgeColours.find((c) => c.hex === value.colour)?.name ?? 'Your colour';
  return (
    <View style={styles.wrap}>
      <View style={styles.preview}>
        <FridgeMini style={value.style} colour={value.colour} width={120} />
        <AppText variant="small" color="muted">
          {`${FRIDGE_TYPES.find((t) => t.style === value.style)?.label ?? ''} · ${colourName}`}
        </AppText>
      </View>

      <AppText variant="section">Type</AppText>
      <View style={styles.grid}>
        {FRIDGE_TYPES.map((t) => {
          const on = t.style === value.style;
          return (
            <Pressable
              key={t.style}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={t.label}
              onPress={() => onChange((c) => ({ ...c, style: t.style }))}
              style={[styles.type, on && styles.typeOn]}
            >
              <FridgeMini style={t.style} colour={value.colour} width={44} />
              <AppText variant="small" style={styles.typeText} numberOfLines={3}>
                {t.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <AppText variant="section">Colour</AppText>
      <View style={styles.swatches}>
        {fridgeColours.map((c) => {
          const on = c.hex === value.colour;
          return (
            <Pressable
              key={c.key}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={c.name}
              onPress={() => onChange((v) => ({ ...v, colour: c.hex }))}
              style={[styles.swatchRing, on && styles.swatchRingOn]}
              hitSlop={4}
            >
              <View style={[styles.swatch, { backgroundColor: c.hex }]} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  preview: { alignItems: 'center', gap: space.sm, paddingVertical: space.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.sm },
  type: {
    width: '31.5%',
    alignItems: 'center',
    gap: space.xs,
    padding: space.sm,
    borderRadius: radii.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  typeOn: { borderColor: colors.ink, backgroundColor: colors.lime },
  typeText: { textAlign: 'center' },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  swatchRing: { padding: 3, borderRadius: 24, borderWidth: 2, borderColor: colors.background },
  swatchRingOn: { borderColor: colors.ink },
  swatch: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: fridgeArt.outline },
});
