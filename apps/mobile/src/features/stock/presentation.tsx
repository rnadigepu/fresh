// How stock is shown: categories, tile colours, unit names, quantity text and the status badge.
// Copy and colours only; the rules (low, expiring, readable units) come from @fresh/domain.
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import {
  CATEGORIES,
  bestDisplay,
  daysUntil,
  expiryBadge,
  expiryStatusOn,
  itemIcon,
  isLow,
  type Category as DomainCategory,
  type Dimension,
  type FoodIcon,
  type Unit,
} from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { foodIconSvg } from '@/features/stock/food-icons.generated';
import type { Item } from '@/features/stock/stock';

// The category list itself lives in the domain package (shared with scan rules).
export const categories = CATEGORIES;
export type Category = DomainCategory;

export const categoryLabel: Record<Category, string> = {
  produce: 'Fruit and veg',
  dairy: 'Dairy',
  meat: 'Meat and fish',
  bakery: 'Bakery',
  pantry: 'Pantry',
  frozen: 'Frozen',
  drinks: 'Drinks',
  other: 'Other',
};

// Soft background per category, so the coloured food icon stays the thing you notice.
const tileColor: Record<Category, string> = {
  produce: colors.okTint,
  dairy: colors.cream,
  meat: colors.alertTint,
  bakery: colors.warnTint,
  pantry: colors.warnTint,
  frozen: colors.okTint,
  drinks: colors.cream,
  other: colors.cream,
};

/** Food picture (Fluent Emoji) on a soft tile. The name picks the icon; the category is the fallback. */
export function Tile({
  name,
  category,
  icon,
  size = 52,
}: {
  name?: string;
  category: string | null;
  /** A picture a person chose; otherwise automatic from the name. */
  icon?: FoodIcon | null;
  size?: number;
}) {
  const c = (categories as readonly string[]).includes(category ?? '') ? (category as Category) : 'other';
  return <IconTile icon={itemIcon({ name: name ?? '', category: c, icon })} background={tileColor[c]} size={size} />;
}

/** A food icon on a rounded tile. Decorative: the text next to it says what it is. */
export function IconTile({ icon, background, size = 52 }: { icon: FoodIcon; background: string; size?: number }) {
  const svg = foodIconSvg[icon];
  const px = Math.round(size * 0.62);
  return (
    <View
      aria-hidden
      style={[styles.tile, { width: size, height: size, borderRadius: size / 3.5, backgroundColor: background }]}
    >
      {svg ? <SvgXml xml={svg} width={px} height={px} /> : null}
    </View>
  );
}

export const unitLabel: Record<Unit, string> = {
  g: 'g',
  kg: 'kg',
  oz: 'oz',
  lb: 'lb',
  ml: 'ml',
  l: 'L',
  tsp: 'tsp',
  tbsp: 'tbsp',
  cup: 'cup',
  each: 'each',
};
export const unitLongLabel: Record<Unit, string> = {
  g: 'grams',
  kg: 'kilograms',
  oz: 'ounces',
  lb: 'pounds',
  ml: 'millilitres',
  l: 'litres',
  tsp: 'teaspoons',
  tbsp: 'tablespoons',
  cup: 'cups',
  each: 'items',
};

/** "0.4 L", "200 g", "5". */
export function quantityText(base: number, dimension: Dimension, preferred?: Unit): string {
  const { value, unit } = bestDisplay(base, dimension, preferred);
  const v = value.toLocaleString(undefined, { maximumFractionDigits: 2 });
  return unit === 'each' ? v : `${v} ${unitLabel[unit]}`;
}

/** "0.4 L left · ~61 kcal/100 ml" (calories only when known and switched on; always an estimate). */
export function itemSubtitle(item: Item, showCalories: boolean): string {
  const left = `${quantityText(item.balance, item.dimension, item.displayUnit)} left`;
  if (!showCalories || item.caloriesPer100 === null) return left;
  const per = item.dimension === 'volume' ? '100 ml' : item.dimension === 'mass' ? '100 g' : 'each';
  return `${left} · ~${Math.round(item.caloriesPer100)} kcal/${per}`;
}

export function itemIsLow(item: Item): boolean {
  return isLow({ id: item.id, dimension: item.dimension, lowThreshold: item.lowThreshold }, item.balance);
}

export function Badge({ item, today }: { item: Item; today: string }) {
  if (itemIsLow(item)) return <Pill text="Low" bg={colors.alertTint} fg="tomato" />;
  const status = expiryStatusOn(item.expiryDate, today, appConfig.stock.expirySoonDays);
  const b = expiryBadge(daysUntil(item.expiryDate, today));
  if (!b) return null;
  const text =
    b.kind === 'expired'
      ? 'Expired'
      : b.kind === 'today'
        ? 'Today'
        : b.kind === 'days'
          ? `${b.n} ${b.n === 1 ? 'day' : 'days'}`
          : `${b.n} weeks`;
  const warn = status === 'expired' || status === 'today' || status === 'soon';
  return warn ? <Pill text={text} bg={colors.warnTint} fg="ink" /> : <Pill text={text} bg={colors.okTint} fg="basil" />;
}

function Pill({ text, bg, fg }: { text: string; bg: string; fg: 'tomato' | 'ink' | 'basil' }) {
  return (
    <AppText variant="caption" color={fg} style={[styles.pill, { backgroundColor: bg }]}>
      {text}
    </AppText>
  );
}

const styles = StyleSheet.create({
  tile: { borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  pill: {
    paddingHorizontal: space.md,
    paddingVertical: space.xs + 2,
    borderRadius: radii.pill,
    overflow: 'hidden',
    fontWeight: '700',
    fontSize: 14,
  },
});
