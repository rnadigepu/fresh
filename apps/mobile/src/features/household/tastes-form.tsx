// What your home likes to eat: cuisines, cooking style, diet and flavours. Sign-up step 4 (Bento design) and
// Settings > Tastes, which also has kitchen staples, cooking time and confidence. Diets are enforced by the safety
// filter; the rest are preferences. All optional.
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import {
  COOKING_STYLES,
  DIETS,
  FLAVOURS,
  normaliseAvoidedFoods,
  type CookTime,
  type CookingConfidence,
  type Diet,
} from '@fresh/domain';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { bento } from '@/components/bento';
import { Button } from '@/components/button';
import { Chip, ChipRow } from '@/components/chip';
import { Icon } from '@/components/icons';
import { StepScreen } from '@/components/step-screen';
import { TextField } from '@/components/text-field';
import { useHousehold } from '@/features/household/household';
import {
  allergenLabel,
  confidenceLabel,
  cookTimeLabel,
  cuisines,
  dietLabel,
  moreCuisines,
  staples,
} from '@/features/household/labels';

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

type Props = {
  step?: number;
  title: string;
  subtitle: string;
  submitLabel: string;
  /** Settings shows everything; sign-up keeps to the essentials. */
  full?: boolean;
  /** Called after everything is saved. */
  onSaved: () => Promise<void> | void;
};

export function TastesForm({ step, title, subtitle, submitLabel, full = false, onSaved }: Props) {
  const h = useHousehold();
  const t = h.me?.tastes;
  const [liked, setLiked] = useState<string[]>(t?.cuisines ?? []);
  const [styles_, setStyles] = useState<string[]>(t?.styles ?? []);
  const [flavours, setFlavours] = useState<string[]>(t?.flavours ?? []);
  const [diets, setDiets] = useState<Diet[]>(h.me?.diets ?? []);
  const [stocked, setStocked] = useState<string[]>(t?.staples ?? []);
  const [time, setTime] = useState<CookTime | undefined>(t?.cookTime);
  const [confidence, setConfidence] = useState<CookingConfidence | undefined>(t?.confidence);
  // Open "More" straight away when one of those cuisines is already chosen.
  const [showMore, setShowMore] = useState(() => (t?.cuisines ?? []).some((c) => moreCuisines.includes(c)));
  const [adding, setAdding] = useState(false);
  const [extra, setExtra] = useState('');
  const [busy, setBusy] = useState(false);

  const staplesShown = normaliseAvoidedFoods([...staples, ...stocked]); // same tidy-up rules as food names
  const addStaple = () => {
    const v = extra.trim();
    if (v) setStocked((s) => normaliseAvoidedFoods([...s, v]));
    setExtra('');
    setAdding(false);
  };

  async function finish() {
    if (!h.me) return;
    setBusy(true);
    try {
      await h.saveTastes(h.me.id, {
        cuisines: liked,
        staples: stocked,
        styles: styles_,
        flavours,
        cookTime: time,
        confidence,
      });
      await h.saveMyDiets(diets);
      await onSaved();
    } catch (e) {
      Alert.alert('Could not save', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const allergies = [...new Set(h.people.flatMap((p) => p.allergies))];
  const picked = liked.length + styles_.length + flavours.length + diets.length;

  return (
    <StepScreen
      step={step}
      title={title}
      subtitle={subtitle}
      footer={<Button label={submitLabel} icon="checkCircle" onPress={finish} busy={busy} />}
    >
      <AppText variant="mono" color="muted">
        Cuisines
      </AppText>
      <ChipRow>
        {[...cuisines, ...(showMore ? moreCuisines : [])].map((c) => (
          <Chip
            key={c}
            label={c}
            tone="lime"
            selected={liked.includes(c)}
            onPress={() => setLiked((s) => toggle(s, c))}
          />
        ))}
        {!showMore ? <Chip label="More" selected={false} onPress={() => setShowMore(true)} /> : null}
      </ChipRow>

      <AppText variant="mono" color="muted">
        Cooking style
      </AppText>
      <ChipRow>
        {COOKING_STYLES.map((c) => (
          <Chip
            key={c}
            label={c}
            tone="lime"
            selected={styles_.includes(c)}
            onPress={() => setStyles((s) => toggle(s, c))}
          />
        ))}
      </ChipRow>

      <AppText variant="mono" color="muted">
        Diet & flavors
      </AppText>
      <ChipRow>
        <Chip label="Everything" tone="lime" selected={diets.length === 0} onPress={() => setDiets([])} />
        {DIETS.map((d) => (
          <Chip
            key={d}
            label={dietLabel[d]}
            tone="lime"
            selected={diets.includes(d)}
            onPress={() => setDiets((s) => toggle(s, d))}
          />
        ))}
        {FLAVOURS.map((f) => (
          <Chip
            key={f}
            label={f}
            tone="lime"
            selected={flavours.includes(f)}
            onPress={() => setFlavours((s) => toggle(s, f))}
          />
        ))}
      </ChipRow>
      <AppText variant="caption" color="muted">
        Diets are always followed, for everyone’s recipes. The rest guides ideas.
      </AppText>

      {full ? (
        <>
          <AppText variant="mono" color="muted">
            Always in your kitchen
          </AppText>
          <ChipRow>
            {staplesShown.map((s) => (
              <Chip
                key={s}
                label={s}
                tone="lime"
                selected={stocked.includes(s)}
                onPress={() => setStocked((x) => toggle(x, s))}
              />
            ))}
            <Chip label="+ Add" selected={false} onPress={() => setAdding((a) => !a)} />
          </ChipRow>
          {adding ? (
            <TextField
              value={extra}
              onChangeText={setExtra}
              placeholder="For example soy sauce"
              maxLength={40}
              returnKeyType="done"
              onSubmitEditing={addStaple}
              autoFocus
            />
          ) : null}
          <AppText variant="mono" color="muted">
            Time you usually have to cook
          </AppText>
          <ChipRow>
            {(Object.keys(cookTimeLabel) as CookTime[]).map((k) => (
              <Chip
                key={k}
                label={cookTimeLabel[k]}
                tone="lime"
                selected={time === k}
                onPress={() => setTime(time === k ? undefined : k)}
              />
            ))}
          </ChipRow>
          <AppText variant="mono" color="muted">
            Cooking confidence
          </AppText>
          <ChipRow>
            {(Object.keys(confidenceLabel) as CookingConfidence[]).map((k) => (
              <Chip
                key={k}
                label={confidenceLabel[k]}
                tone="lime"
                selected={confidence === k}
                onPress={() => setConfidence(confidence === k ? undefined : k)}
              />
            ))}
          </ChipRow>
        </>
      ) : (
        <View style={styles.ready}>
          <View style={bento.flex}>
            <AppText variant="mono" color="lime">
              Ready to start
            </AppText>
            <AppText variant="small" color="onInk">
              {[
                h.household?.name,
                allergies.length ? `avoids ${allergies.map((a) => allergenLabel[a].toLowerCase()).join(', ')}` : null,
                `${picked} ${picked === 1 ? 'taste' : 'tastes'}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </AppText>
          </View>
          <Icon name="fridge" color={colors.lime} size={24} />
        </View>
      )}
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  ready: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.ink,
    borderRadius: radii.xl,
    padding: space.lg,
  },
});
