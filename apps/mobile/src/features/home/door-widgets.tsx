// What the widgets on the Home fridge door show (owner request 2026-12-18, decision 0025). fridge-door.tsx places
// them, moves them and hides them; this file only draws each face. Rules (what to show) live in @fresh/domain.
import { StyleSheet, View } from 'react-native';
import { eatFirstWhen, itemIcon } from '@fresh/domain';
import { colors, fonts, fridgeArt, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Icon } from '@/components/icons';
import { IconTile } from '@/features/stock/presentation';
import type { Item } from '@/features/stock/stock';

/** The "Eat me first" magnet: the food that goes off soonest, or a calm "all fresh" when nothing is close. */
export function EatFirstFace({ pick, height }: { pick: { item: Item; days: number } | null; height: number }) {
  const tile = Math.max(24, Math.round(height * 0.3));
  const soon = !!pick && pick.days <= 1;
  return (
    <View style={styles.face}>
      <AppText style={styles.label} numberOfLines={1} maxFontSizeMultiplier={1.1}>
        EAT ME FIRST
      </AppText>
      {pick ? (
        <>
          <View style={styles.row}>
            <IconTile icon={itemIcon(pick.item)} size={tile} />
            <AppText style={styles.name} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={1.1}>
              {pick.item.name}
            </AppText>
          </View>
          <View style={[styles.when, soon && styles.whenSoon]}>
            <AppText style={[styles.whenText, soon && styles.whenTextSoon]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
              {eatFirstWhen(pick.days)}
            </AppText>
          </View>
        </>
      ) : (
        <View style={styles.row}>
          <Icon name="check" color={colors.success} size={20} />
          <AppText style={styles.calm} numberOfLines={2} maxFontSizeMultiplier={1.1}>
            Nothing going off soon
          </AppText>
        </View>
      )}
    </View>
  );
}

/** Words for screen readers, so the magnet makes sense without seeing it. */
export function eatFirstLabel(pick: { item: Item; days: number } | null): string {
  if (!pick) return 'Eat me first: nothing going off soon';
  const when = pick.days <= 0 ? 'today' : pick.days === 1 ? 'tomorrow' : `in ${pick.days} days`;
  return `Eat me first: ${pick.item.name}, goes off ${when}`;
}

const styles = StyleSheet.create({
  face: {
    flex: 1,
    padding: space.sm,
    gap: space.xs,
    justifyContent: 'space-between',
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 2.5,
    borderColor: fridgeArt.outline,
  },
  label: { fontFamily: fonts.heading, fontSize: 10, lineHeight: 13, letterSpacing: 1.2, color: colors.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flexShrink: 1 },
  name: { flex: 1, fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 17, color: colors.ink },
  calm: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 16, color: colors.ink },
  when: {
    alignSelf: 'flex-start',
    paddingHorizontal: space.sm,
    paddingVertical: 1,
    borderRadius: radii.pill,
    backgroundColor: colors.amberTint,
  },
  whenSoon: { backgroundColor: colors.dangerTint },
  whenText: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.amber },
  whenTextSoon: { color: colors.danger },
});
