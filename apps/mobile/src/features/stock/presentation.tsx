// How stock is shown: categories, tile colours, unit names, quantity text and the status badge.
// Copy and colours only; the rules (low, expiring, readable units) come from @fresh/domain.
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import {
  CATEGORIES,
  bestDisplay,
  daysUntil,
  foodColourFor,
  itemIcon,
  isLow,
  type Category as DomainCategory,
  type Dimension,
  type FoodIcon,
  type Unit,
} from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, foodTints, radii } from '@fresh/ui';
import { Tag } from '@/components/bento';
import { locationLabel } from '@/features/household/labels';
import { foodIconSvg } from '@/features/stock/food-icons.generated';
import type { Item } from '@/features/stock/stock';
import { shortDate } from '@/lib/dates';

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

/**
 * Food picture (Food Icon Pack) on a soft tile tinted in the food's own colour (owner request 2026-12-05).
 * The name picks the icon; the category is the fallback. Status (expiring, low) is shown by the badges, not here.
 */
export function Tile({
  name,
  category,
  icon,
  size = 40,
  background,
}: {
  name?: string;
  category: string | null;
  /** A picture a person chose; otherwise automatic from the name. */
  icon?: FoodIcon | null;
  size?: number;
  /** Only to override the food's own colour. */
  background?: string;
}) {
  const c = (categories as readonly string[]).includes(category ?? '') ? (category as Category) : 'other';
  return <IconTile icon={itemIcon({ name: name ?? '', category: c, icon })} background={background} size={size} />;
}

/** A food icon on a rounded tile. Decorative: the text next to it says what it is. */
export function IconTile({ icon, background, size = 40 }: { icon: FoodIcon; background?: string; size?: number }) {
  const svg = foodIconSvg[icon];
  const fill = background ?? foodTints[foodColourFor(icon)];
  // Food Icon Pack drawings leave a wide margin inside their box, so they fill most of the tile.
  const px = Math.round(size * 0.84);
  return (
    <View
      aria-hidden
      style={[styles.tile, { width: size, height: size, borderRadius: radii.sm, backgroundColor: fill }]}
    >
      {svg ? <SvgXml xml={svg} width={px} height={px} color={colors.ink} /> : null}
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

/** "250 G · CRISPER" style line under an item's name. */
export function itemMeta(item: Item): string {
  return [quantityText(item.balance, item.dimension, item.displayUnit), item.location && locationLabel[item.location]]
    .filter(Boolean)
    .join(' · ');
}

/** Fridge row line: amount, expiry date right next to it, then shelf. "250 g · Exp 12 Dec · Crisper · Low". */
export function stockLine(item: Item): string {
  return [
    quantityText(item.balance, item.dimension, item.displayUnit),
    item.expiryDate ? `Exp ${shortDate(item.expiryDate)}` : 'No expiry date',
    item.location && locationLabel[item.location],
    itemIsLow(item) ? 'Low' : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** "TODAY", "1D LEFT", "3W LEFT". Amber up to a day, lime while soon, quiet after that. */
export function ExpiryTag({ item, today }: { item: Item; today: string }) {
  const days = daysUntil(item.expiryDate, today);
  if (days === null) return itemIsLow(item) ? <Tag text="Low" tone="amber" /> : null;
  const text =
    days < 0 ? 'Expired' : days === 0 ? 'Today' : days < 14 ? `${days}d left` : `${Math.round(days / 7)}w left`;
  const tone = days <= 1 ? 'amber' : days <= appConfig.stock.expirySoonDays ? 'lime' : 'quiet';
  return <Tag text={text} tone={tone} />;
}

const money = new Intl.NumberFormat(appConfig.money.locale, { style: 'currency', currency: appConfig.money.currency });
/** "$3.50". Put "~" in front wherever it is an estimate. */
export const formatMoney = (cents: number) => money.format(cents / 100);

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center' },
});
