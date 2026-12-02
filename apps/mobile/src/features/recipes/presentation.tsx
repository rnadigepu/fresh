// How recipes look: the big coloured card, the "Have all" / "Need N" badge, and ingredient wording.
// Copy and colours only; matching, ranking and cooking rules come from @fresh/domain.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { IngredientMatch } from '@fresh/domain';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { quantityText, unitLabel } from '@/features/stock/presentation';
import type { Item } from '@/features/stock/stock';

/** Tomato card with decorative food shapes (placeholder until real photos exist; DESIGN.md known gap). */
export function HeroCard({ pill, title, subtitle }: { pill: string; title: string; subtitle?: string }) {
  return (
    <View style={styles.hero}>
      <View aria-hidden style={styles.sun} />
      <View aria-hidden style={styles.pea} />
      <View style={styles.pill}>
        <AppText style={styles.pillText}>{pill}</AppText>
      </View>
      <View style={styles.heroBottom}>
        <AppText variant="display" style={styles.heroTitle} numberOfLines={3}>
          {title}
        </AppText>
        {subtitle ? <AppText style={styles.heroSub}>{subtitle}</AppText> : null}
      </View>
    </View>
  );
}

export function NeedBadge({ need }: { need: number }) {
  const ok = need === 0;
  return (
    <View style={[styles.badge, { backgroundColor: ok ? colors.okTint : colors.warnTint }]}>
      <AppText style={[styles.badgeText, { color: ok ? colors.basil : colors.ink }]}>
        {ok ? 'Have all' : `Need ${need}`}
      </AppText>
    </View>
  );
}

export function InfoChip({ children, tone = 'plain' }: { children: ReactNode; tone?: 'plain' | 'ok' }) {
  return (
    <View style={[styles.chip, tone === 'ok' ? styles.chipOk : styles.chipPlain]}>
      <AppText style={[styles.chipText, tone === 'ok' && { color: colors.basil }]}>{children}</AppText>
    </View>
  );
}

/** "2 eggs", "50 g cheddar", "salt" (to taste). */
export function amountText(m: IngredientMatch): string {
  const { quantity, unit, name } = m.line;
  if (quantity === null || unit === null) return name;
  const q = quantity.toLocaleString(undefined, { maximumFractionDigits: 2 });
  return unit === 'each' ? `${q} ${name}` : `${q} ${unitLabel[unit]} ${name}`;
}

/** The small line under an ingredient: what the fridge has, or what is missing. */
export function stockNote(m: IngredientMatch, items: readonly Item[]): { text: string; warn: boolean } {
  const item = m.item ? items.find((i) => i.id === m.item!.id) : undefined;
  const have = item ? quantityText(item.balance, item.dimension, item.displayUnit) : '';
  switch (m.status) {
    case 'have':
      return m.needBase !== null && item && item.balance - m.needBase <= 1e-9
        ? { text: `Last ${have} in stock`, warn: true }
        : { text: `Have ${have}`, warn: false };
    case 'short':
      return { text: `Only ${have} in your fridge`, warn: true };
    case 'unmeasured':
      return { text: `Have ${have} · not taken off automatically`, warn: false };
    case 'pantry':
      return { text: 'Kitchen staple', warn: false };
    case 'missing':
      return { text: 'Not in your fridge', warn: true };
  }
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.tomato,
    borderRadius: radii.lg + 8,
    padding: space.xl,
    minHeight: 220,
    overflow: 'hidden',
    justifyContent: 'space-between',
    gap: space.lg,
  },
  sun: {
    position: 'absolute',
    right: -40,
    top: -40,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: colors.butter,
  },
  pea: {
    position: 'absolute',
    right: 40,
    top: 90,
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: colors.leaf,
  },
  pill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    maxWidth: '90%',
  },
  pillText: { fontWeight: '700', fontSize: 15 },
  heroBottom: { gap: space.xs },
  heroTitle: { color: colors.cream, fontSize: 32, lineHeight: 38 },
  heroSub: { color: colors.cream },
  badge: { borderRadius: radii.md, paddingHorizontal: space.md, paddingVertical: 6 },
  badgeText: { fontWeight: '700', fontSize: 15 },
  chip: { borderRadius: radii.pill, paddingHorizontal: space.lg, paddingVertical: space.sm, borderWidth: 1 },
  chipPlain: { backgroundColor: colors.surface, borderColor: colors.border },
  chipOk: { backgroundColor: colors.okTint, borderColor: colors.okTint },
  chipText: { fontSize: 16 },
});
