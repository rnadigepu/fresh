// New screen (not in the prototype): join a household with an invite code. Owner to review in the PR.
import { useState } from 'react';
import { router } from 'expo-router';
import { DIETS, normaliseDisplayName, normaliseInviteCode, type Diet } from '@fresh/domain';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Chip, ChipRow } from '@/components/chip';
import { dietLabel } from '@/features/household/labels';
import { StepScreen } from '@/components/step-screen';
import { TextField } from '@/components/text-field';
import { useHousehold } from '@/features/household/household';

export default function Join() {
  const h = useHousehold();
  const [name, setName] = useState(h.displayName);
  const [code, setCode] = useState('');
  const [diets, setDiets] = useState<Diet[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function join() {
    const nm = normaliseDisplayName(name);
    const c = normaliseInviteCode(code);
    if (!nm) return setError('Please enter your name.');
    if (!c) return setError('Invite codes have 8 letters and numbers, like ABCD-EFGH.');
    setBusy(true);
    setError(null);
    try {
      await h.joinHousehold(c, nm);
      if (diets.length) await h.saveMyDiets(diets);
      router.replace('/safety');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <StepScreen
      title="Join a household"
      subtitle="Ask someone in the household to send you an invite code from the app."
      footer={<Button label="Join" onPress={join} busy={busy} />}
    >
      <TextField label="Your name" value={name} onChangeText={setName} placeholder="For example Sam" maxLength={60} />
      <TextField
        label="Invite code"
        value={code}
        onChangeText={(t) => {
          setCode(t.toUpperCase());
          setError(null);
        }}
        placeholder="ABCD-EFGH"
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={9}
        error={error}
      />
      <AppText variant="title">Your diet</AppText>
      <ChipRow>
        {DIETS.map((d) => (
          <Chip
            key={d}
            label={dietLabel[d]}
            selected={diets.includes(d)}
            onPress={() => setDiets((s) => (s.includes(d) ? s.filter((x) => x !== d) : [...s, d]))}
          />
        ))}
      </ChipRow>
      <AppText variant="caption" color="muted">
        You will add your own allergies next. Each code works once and lasts 7 days.
      </AppText>
    </StepScreen>
  );
}
