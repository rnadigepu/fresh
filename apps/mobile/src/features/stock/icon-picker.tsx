// Choose a picture for a fridge item (owner request 2026-12-02), or go back to the automatic one picked from its
// name. Shown on Update stock. Pictures: Food Icon Pack (CC BY 4.0) and Microsoft Fluent Emoji (MIT), see
// apps/mobile/assets/food/LICENSE.md. Over 500 pictures, so the grid shows matches for the item's name and a search.
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { FOOD_ICONS, foodIconFor, foodIconLabel, searchFoodIcons, type FoodIcon } from '@fresh/domain';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { IconTile } from '@/features/stock/presentation';

const label = foodIconLabel;
const PAGE = 60;

// Before anything is typed: pictures that share a word with the item's name.
function suggestionsFor(name: string): FoodIcon[] {
  const seen = new Set<FoodIcon>();
  for (const word of name.split(/[^A-Za-z]+/).filter((w) => w.length > 2)) {
    for (const icon of searchFoodIcons(word)) seen.add(icon);
  }
  return [...seen];
}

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
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const suggested = useMemo(() => suggestionsFor(name), [name]);
  const results = useMemo(
    () => (query.trim() ? searchFoodIcons(query) : suggested.length ? suggested : [...FOOD_ICONS]),
    [query, suggested],
  );
  const shown = results.slice(0, limit);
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
      <TextField
        placeholder={`Search ${FOOD_ICONS.length} pictures`}
        accessibilityLabel="Search pictures"
        value={query}
        onChangeText={(t) => {
          setQuery(t);
          setLimit(PAGE);
        }}
        autoCorrect={false}
        returnKeyType="search"
      />
      {!query.trim() && suggested.length ? (
        <AppText variant="caption" color="muted">
          Matching the name. Search to see the rest.
        </AppText>
      ) : null}
      {query.trim() && results.length === 0 ? (
        <AppText variant="small" color="muted">
          No picture called that. Try a shorter word.
        </AppText>
      ) : null}
      <View style={styles.grid}>
        {shown.map((k) => (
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
      {results.length > shown.length ? (
        <Button
          label={`Show more (${results.length - shown.length})`}
          variant="secondary"
          onPress={() => setLimit((n) => n + PAGE)}
        />
      ) : null}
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
