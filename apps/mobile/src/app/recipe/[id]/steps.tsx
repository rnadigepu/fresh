// Recipe steps (design 12): one step at a time, with a countdown for steps that have a wait.
// The timer counts from a fixed end time, so it stays right even if the phone was busy for a moment.
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Vibration, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import { formatTimer } from '@fresh/domain';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { StepScreen } from '@/components/step-screen';
import { useRecipes } from '@/features/recipes/recipes';

type Timer = { step: number; endsAt: number | null; left: number };

export default function Steps() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const recipe = useRecipes().recipes.find((x) => x.id === id);
  const [current, setCurrent] = useState(0);
  const [timer, setTimer] = useState<Timer | null>(null);

  // Tick while a timer runs; buzz once when it reaches zero.
  useEffect(() => {
    if (!timer?.endsAt) return;
    const endsAt = timer.endsAt;
    const handle = setInterval(() => {
      const left = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
      setTimer((t) => (t ? { ...t, left, endsAt: left === 0 ? null : t.endsAt } : t));
      if (left === 0) Vibration.vibrate([0, 400, 200, 400]);
    }, 250);
    return () => clearInterval(handle);
  }, [timer?.endsAt]);

  if (!recipe) {
    return (
      <StepScreen title="Recipe not found">
        <AppText color="muted">This idea is no longer available.</AppText>
        <Button label="Back to recipes" variant="secondary" onPress={() => router.navigate('/recipes')} />
      </StepScreen>
    );
  }

  const steps = recipe.steps;
  const last = current === steps.length - 1;

  function toggleTimer(i: number, seconds: number) {
    setTimer((t) => {
      if (t && t.step === i && t.endsAt) return { ...t, endsAt: null }; // pause
      const left = t && t.step === i && t.left > 0 ? t.left : seconds; // resume, or start again
      return { step: i, left, endsAt: Date.now() + left * 1000 };
    });
  }

  return (
    <StepScreen
      footer={
        <View style={styles.footer}>
          <View style={styles.backBtn}>
            <Button
              label="Back"
              variant="text"
              onPress={() => (current === 0 ? router.back() : setCurrent((c) => c - 1))}
            />
          </View>
          <View style={styles.flex}>
            <Button
              label={last ? 'Done cooking' : 'Next step'}
              onPress={() => (last ? router.back() : setCurrent((c) => c + 1))}
            />
          </View>
        </View>
      }
    >
      <View style={styles.head}>
        <AppText variant="heading" style={styles.title}>
          {recipe.title}
        </AppText>
        <AppText color="muted">
          {recipe.minutes} min · serves {recipe.servings}
        </AppText>
      </View>

      <View
        style={styles.progress}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 1, max: steps.length, now: current + 1 }}
        accessibilityLabel={`Step ${current + 1} of ${steps.length}`}
      >
        {steps.map((_, i) => (
          <View key={i} style={[styles.bar, { backgroundColor: i <= current ? colors.basil : colors.border }]} />
        ))}
      </View>

      {steps.map((step, i) => {
        const done = i < current;
        const active = i === current;
        const t = timer?.step === i ? timer : null;
        return (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityHint="Go to this step"
            onPress={() => setCurrent(i)}
            style={[styles.card, active && styles.cardActive, done && styles.cardDone]}
          >
            <View style={styles.row}>
              <View style={[styles.num, active && styles.numActive, done && styles.numDone]}>
                {done ? (
                  <Svg width={16} height={16} viewBox="0 0 24 24" aria-hidden>
                    <Path
                      d="M5 12.5l4.5 4.5L19 7.5"
                      stroke={colors.cream}
                      strokeWidth={3}
                      fill="none"
                      strokeLinecap="round"
                    />
                  </Svg>
                ) : (
                  <AppText style={[styles.numText, active && { color: colors.cream }]}>{i + 1}</AppText>
                )}
              </View>
              <AppText variant="title" style={[styles.flex, done && { color: colors.muted }]}>
                {step.title}
              </AppText>
              {step.timerSeconds ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    t?.endsAt
                      ? `Pause timer, ${formatTimer(t.left)} left`
                      : t && t.left === 0
                        ? 'Timer done. Start again'
                        : `Start ${formatTimer(t?.left ?? step.timerSeconds)} timer`
                  }
                  onPress={() => toggleTimer(i, step.timerSeconds!)}
                  style={[styles.timer, t && t.left === 0 && !t.endsAt && { backgroundColor: colors.okTint }]}
                >
                  <Svg width={18} height={18} viewBox="0 0 24 24" aria-hidden>
                    <Circle cx={12} cy={13} r={8} stroke={colors.ink} strokeWidth={2.2} fill="none" />
                    <Path
                      d="M12 9v4l2.5 2M10 2h4"
                      stroke={colors.ink}
                      strokeWidth={2.2}
                      fill="none"
                      strokeLinecap="round"
                    />
                  </Svg>
                  <AppText style={styles.timerText}>
                    {t && t.left === 0 && !t.endsAt ? 'Done' : formatTimer(t?.left ?? step.timerSeconds)}
                  </AppText>
                </Pressable>
              ) : null}
            </View>
            <AppText color={done ? 'muted' : 'ink'} style={styles.body}>
              {step.text}
            </AppText>
          </Pressable>
        );
      })}
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  head: { gap: 2 },
  title: { fontSize: 26, lineHeight: 32 },
  progress: { flexDirection: 'row', gap: space.sm },
  bar: { flex: 1, height: 8, borderRadius: 4 },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.lg + 8,
    padding: space.xl,
    gap: space.sm,
  },
  cardActive: { borderColor: colors.basil, borderWidth: 2 },
  cardDone: { opacity: 0.8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  num: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numActive: { backgroundColor: colors.basil },
  numDone: { backgroundColor: colors.basil, opacity: 0.75 },
  numText: { fontWeight: '700' },
  timer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    backgroundColor: colors.warnTint,
    borderRadius: radii.pill,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    minHeight: 44,
  },
  timerText: { fontWeight: '700' },
  body: { fontSize: 17, lineHeight: 25, paddingLeft: 44 },
  footer: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
  backBtn: { width: 120 },
  flex: { flex: 1 },
});
