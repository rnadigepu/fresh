// What you love to eat: cuisines, kitchen staples, cooking time and confidence. Used by sign-up step 4 and by
// Settings > Tastes (owner request 2026-12-02: people can change their cuisines later). All optional.
import { useState } from 'react';
import { Alert } from 'react-native';
import { normaliseAvoidedFoods, type CookTime, type CookingConfidence, type Tastes } from '@fresh/domain';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Chip, ChipRow } from '@/components/chip';
import { StepScreen } from '@/components/step-screen';
import { TextField } from '@/components/text-field';
import { useHousehold } from '@/features/household/household';
import { confidenceLabel, cookTimeLabel, cuisines, moreCuisines, staples } from '@/features/household/labels';

const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

type Props = {
  step?: number;
  title: string;
  subtitle: string;
  submitLabel: string;
  /** Called after the tastes are saved. */
  onSaved: () => Promise<void> | void;
};

export function TastesForm({ step, title, subtitle, submitLabel, onSaved }: Props) {
  const h = useHousehold();
  const t = h.me?.tastes;
  const [liked, setLiked] = useState<string[]>(t?.cuisines ?? []);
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
      const tastes: Tastes = { cuisines: liked, staples: stocked, cookTime: time, confidence };
      await h.saveTastes(h.me.id, tastes);
      await onSaved();
    } catch (e) {
      Alert.alert('Could not save', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <StepScreen
      step={step}
      title={title}
      subtitle={subtitle}
      footer={<Button label={submitLabel} onPress={finish} busy={busy} />}
    >
      <AppText variant="title">Cuisines you like</AppText>
      <ChipRow>
        {[...cuisines, ...(showMore ? moreCuisines : [])].map((c) => (
          <Chip key={c} label={c} selected={liked.includes(c)} onPress={() => setLiked((s) => toggle(s, c))} />
        ))}
        {!showMore ? <Chip label="More" selected={false} onPress={() => setShowMore(true)} /> : null}
      </ChipRow>

      <AppText variant="title">Always in your kitchen</AppText>
      <ChipRow>
        {staplesShown.map((s) => (
          <Chip key={s} label={s} selected={stocked.includes(s)} onPress={() => setStocked((x) => toggle(x, s))} />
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

      <AppText variant="title">A bit more about you</AppText>
      <AppText color="muted">Time you usually have to cook</AppText>
      <ChipRow>
        {(Object.keys(cookTimeLabel) as CookTime[]).map((k) => (
          <Chip
            key={k}
            label={cookTimeLabel[k]}
            selected={time === k}
            onPress={() => setTime(time === k ? undefined : k)}
          />
        ))}
      </ChipRow>
      <AppText color="muted">Cooking confidence</AppText>
      <ChipRow>
        {(Object.keys(confidenceLabel) as CookingConfidence[]).map((k) => (
          <Chip
            key={k}
            label={confidenceLabel[k]}
            selected={confidence === k}
            onPress={() => setConfidence(confidence === k ? undefined : k)}
          />
        ))}
      </ChipRow>
    </StepScreen>
  );
}
