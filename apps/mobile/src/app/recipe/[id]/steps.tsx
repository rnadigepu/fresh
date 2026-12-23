// Steps (Bento design): one timer for the whole recipe, steps to tick off, then "I cooked this". A step with its own
// wait has a button that sets the timer to it. The timer counts to a fixed end time, so a busy phone keeps it right.
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Vibration, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { formatTimer } from '@fresh/domain';
import { colors, fonts, minTouchTarget, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { bento, CheckBox, ListCard, RoundButton, rowStyle } from '@/components/bento';
import { Button } from '@/components/button';
import { Icon } from '@/components/icons';
import { FillBar } from '@/components/motion';
import { PressScale } from '@/components/press-scale';
import { StepScreen } from '@/components/step-screen';
import { useHousehold } from '@/features/household/household';
import { useRecipes } from '@/features/recipes/recipes';
import { CookedSheet } from '@/features/recipes/cooked-sheet';
import { useCook } from '@/features/recipes/use-cook';
import { tickHaptic } from '@/lib/motion';

type Timer = { total: number; left: number; endsAt: number | null; label: string };

export default function Steps() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const h = useHousehold();
  const recipe = useRecipes().find(id)?.recipe;
  const { busy, cooked, used, run } = useCook(recipe);
  useKeepAwake(); // the phone lies on the bench while cooking; the steps and timer stay readable
  const [done, setDone] = useState<Set<number>>(new Set());
  const [timer, setTimer] = useState<Timer | null>(null);

  // Tick while the timer runs; buzz once when it reaches zero.
  const endsAt = timer?.endsAt ?? null;
  useEffect(() => {
    if (!endsAt) return;
    const handle = setInterval(() => {
      const left = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
      setTimer((t) => (t ? { ...t, left, endsAt: left === 0 ? null : t.endsAt } : t));
      if (left === 0) Vibration.vibrate([0, 400, 200, 400]);
    }, 250);
    return () => clearInterval(handle);
  }, [endsAt]);

  if (!recipe) {
    return (
      <StepScreen title="Recipe not found">
        <AppText color="muted">This idea is no longer available.</AppText>
        <Button
          label="Back"
          variant="secondary"
          onPress={() => (h.isScreen ? router.replace('/fridge-screen') : router.navigate('/recipes'))}
        />
      </StepScreen>
    );
  }

  const whole: Timer = {
    total: recipe.minutes * 60,
    left: recipe.minutes * 60,
    endsAt: null,
    label: 'Whole recipe timer',
  };
  const t = timer ?? whole;
  const running = t.endsAt !== null;
  const start = (from: Timer) => {
    const left = from.left > 0 ? from.left : from.total;
    setTimer({ ...from, left, endsAt: Date.now() + left * 1000 });
  };

  async function finish() {
    await run();
  }

  function leave() {
    if (h.isScreen) router.navigate('/fridge-screen');
    else router.navigate('/');
  }

  return (
    <StepScreen
      headerLabel={recipe.title}
      headerNote={`${recipe.steps.length} steps · ${recipe.minutes} min · serves ${recipe.servings}`}
      footer={
        <Button
          label={cooked ? 'Stock updated' : 'I cooked this · Deduct ingredients'}
          variant={cooked ? 'lime' : 'primary'}
          leftIcon="checkCircle"
          busy={busy}
          disabled={cooked}
          onPress={finish}
        />
      }
    >
      {used ? <CookedSheet used={used} onDone={leave} /> : null}
      <View style={styles.timer}>
        <View style={bento.row}>
          <View style={bento.flex}>
            <AppText variant="mono" color="onInkMuted">
              {t.label}
            </AppText>
            <AppText style={styles.clock} accessibilityLabel={`${formatTimer(t.left)} left`}>
              {formatTimer(t.left)}
            </AppText>
          </View>
          <RoundButton icon="retry" label="Reset timer" tone="panel" onPress={() => setTimer(null)} />
          <PressScale
            accessibilityRole="button"
            haptic
            onPress={() => (running ? setTimer({ ...t, endsAt: null }) : start(t))}
            style={styles.start}
          >
            <Icon name={running ? 'pause' : 'play'} color={colors.ink} size={16} />
            <AppText style={styles.startText}>{running ? 'Pause' : 'Start'}</AppText>
          </PressScale>
        </View>
        <FillBar share={t.total > 0 ? t.left / t.total : 0} ms={250} track={colors.panelRaised} fill={colors.lime} />
      </View>

      <View style={bento.between}>
        <AppText variant="mono" color="muted">
          All steps
        </AppText>
        <AppText variant="mono" color="success">{`${done.size} / ${recipe.steps.length} done`}</AppText>
      </View>
      <FillBar share={recipe.steps.length ? done.size / recipe.steps.length : 0} track={colors.border} fill={colors.ink} />

      <ListCard>
        {recipe.steps.map((step, i) => {
          const ticked = done.has(i);
          return (
            <View key={i} style={[rowStyle(i), styles.step]}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: ticked }}
                accessibilityLabel={`Step ${i + 1}, ${step.title}. ${step.text}`}
                onPress={() => {
                  tickHaptic();
                  setDone((d) => {
                    const next = new Set(d);
                    if (!next.delete(i)) next.add(i);
                    return next;
                  });
                }}
                style={styles.tick}
              >
                <CheckBox checked={ticked} />
                <View style={bento.flex}>
                  <AppText variant="mono" color="muted">
                    {`Step ${String(i + 1).padStart(2, '0')} · ${step.title}`}
                  </AppText>
                  <AppText variant="small" color={ticked ? 'muted' : 'ink'} style={styles.text}>
                    {step.text}
                  </AppText>
                </View>
              </Pressable>
              {step.timerSeconds ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Start ${formatTimer(step.timerSeconds)} timer for this step`}
                  onPress={() =>
                    start({
                      total: step.timerSeconds!,
                      left: step.timerSeconds!,
                      endsAt: null,
                      label: `Step ${i + 1} timer`,
                    })
                  }
                  style={styles.stepTimer}
                >
                  <Icon name="clock" color={colors.ink} size={14} />
                  <AppText variant="mono">{formatTimer(step.timerSeconds)}</AppText>
                </Pressable>
              ) : null}
            </View>
          );
        })}
      </ListCard>
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  timer: {
    gap: space.md,
    backgroundColor: colors.ink,
    borderRadius: radii.xl,
    padding: space.lg,
  },
  clock: { fontFamily: fonts.mono, fontSize: 30, lineHeight: 38, color: colors.onInk },
  start: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: minTouchTarget,
    paddingHorizontal: space.lg,
    borderRadius: radii.pill,
    backgroundColor: colors.lime,
  },
  startText: { fontFamily: fonts.bodyBold, fontSize: 14 },
  step: { alignItems: 'flex-start' },
  tick: { flex: 1, flexDirection: 'row', gap: space.md, alignItems: 'flex-start', minHeight: minTouchTarget },
  text: { fontSize: 15, lineHeight: 22 },
  stepTimer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    minHeight: 36,
    paddingHorizontal: space.md,
    borderRadius: radii.pill,
    backgroundColor: colors.lime,
  },
});
