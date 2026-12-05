// Optional add-ons for a fridge recipe (owner request 2026-12-05): things to buy that would make it better, never
// needed to cook it. They have already passed filterRecipes (unsafe ones are removed), so this only shows them and
// puts the ones the person picks on the shopping list.
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import type { AddOn, FullRecipe } from '@fresh/domain';
import { colors, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { bento, ListCard, RoundButton, rowStyle } from '@/components/bento';
import { Icon } from '@/components/icons';
import { useRecipes } from '@/features/recipes/recipes';
import { tapHaptic } from '@/lib/motion';

export function AddOns({ recipe }: { recipe: FullRecipe }) {
  const r = useRecipes();
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  if (recipe.addOns.length === 0) return null;

  async function add(a: AddOn) {
    if (busy || added.has(a.name)) return;
    setBusy(a.name);
    try {
      await r.addToShopping([{ ...a, quantity: null, unit: null, itemId: null, pantry: false }], recipe.title);
      tapHaptic();
      setAdded((s) => new Set(s).add(a.name));
    } catch (e) {
      Alert.alert('Could not add', (e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <View style={bento.between}>
        <AppText variant="mono" color="muted">
          Make it better · optional
        </AppText>
        <Icon name="sparkle" color={colors.muted} size={16} />
      </View>
      <ListCard>
        {recipe.addOns.map((a, i) => {
          const done = added.has(a.name);
          return (
            <View key={a.name} style={rowStyle(i)}>
              <View style={bento.flex}>
                <AppText variant="title">{a.name}</AppText>
                {a.why ? (
                  <AppText variant="caption" color="muted">
                    {a.why}
                  </AppText>
                ) : null}
              </View>
              <RoundButton
                icon={done ? 'check' : 'plus'}
                tone={done ? 'lime' : 'surface'}
                label={done ? `${a.name} is on your shopping list` : `Add ${a.name} to shopping list`}
                disabled={!done && busy !== null}
                onPress={() => void add(a)}
              />
            </View>
          );
        })}
      </ListCard>
      <AppText variant="caption" color="muted" style={styles.note}>
        You can cook this without them. Tap + to put one on your shopping list.
      </AppText>
    </>
  );
}

const styles = StyleSheet.create({
  note: { marginTop: -space.sm },
});
