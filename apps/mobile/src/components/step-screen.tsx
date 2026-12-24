// Layout shared by sign-up steps and detail screens: round back button, "STEP 02 / 04" with a progress bar or a
// centred title, scrolling content, and a footer with the main action.
import { useEffect, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useCanGoBack } from 'expo-router';
import { colors, minTouchTarget, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { bento, RoundButton } from '@/components/bento';
import { FillBar } from '@/components/motion';

const STEPS = 5;

type Props = {
  step?: number;
  /** Big heading. */
  title?: string;
  /** Centred title in the header bar (detail screens such as Update stock). */
  headerLabel?: string;
  /** Small line under the centred title. */
  headerNote?: string;
  /** Extra control on the right of the header. */
  headerRight?: ReactNode;
  subtitle?: string;
  /** Tag above the heading, such as "SAFETY FIRST". */
  eyebrow?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  onBack?: (() => void) | null; // null hides the back button
  backIcon?: 'back' | 'close';
  /** Decoration drawn behind everything, such as the drifting bubbles on the sign-in screens. */
  backdrop?: ReactNode;
};

export function StepScreen(p: Props) {
  const { step, title, headerLabel, headerNote, headerRight, subtitle, eyebrow, children, footer } = p;
  const canGoBack = useCanGoBack();
  const back = p.onBack === undefined ? (canGoBack ? () => router.back() : null) : p.onBack;
  return (
    <SafeAreaView style={bento.screen} edges={['top', 'bottom']}>
      {p.backdrop}
      <KeyboardAvoidingView style={bento.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          {back ? (
            <RoundButton icon={p.backIcon ?? 'back'} label={p.backIcon === 'close' ? 'Close' : 'Back'} onPress={back} />
          ) : (
            <View style={styles.spacer} />
          )}
          {headerLabel ? (
            <View style={styles.center}>
              <AppText variant="section" style={styles.centerText} numberOfLines={1}>
                {headerLabel}
              </AppText>
              {headerNote ? (
                <AppText variant="mono" color="muted" style={styles.centerText} numberOfLines={1}>
                  {headerNote}
                </AppText>
              ) : null}
            </View>
          ) : (
            <View style={bento.flex} />
          )}
          {headerRight ??
            (step ? (
              <AppText variant="mono" color="muted">{`Step 0${step} / 0${STEPS}`}</AppText>
            ) : (
              <View style={styles.spacer} />
            ))}
        </View>
        {step ? (
          <View
            style={styles.progress}
            accessibilityRole="progressbar"
            accessibilityLabel={`Step ${step} of ${STEPS}`}
            accessibilityValue={{ min: 1, max: STEPS, now: step }}
          >
            {Array.from({ length: STEPS }, (_, i) => (
              <View key={i} style={styles.seg}>
                <Segment on={i < step} fresh={i === step - 1} />
              </View>
            ))}
          </View>
        ) : null}
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {eyebrow}
          {title || subtitle ? (
            <View style={styles.heads}>
              {title ? <AppText variant="heading">{title}</AppText> : null}
              {subtitle ? (
                <AppText variant="small" color="muted">
                  {subtitle}
                </AppText>
              ) : null}
            </View>
          ) : null}
          {children}
        </ScrollView>
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** One piece of the progress bar. The newest piece fills as the step opens. */
function Segment({ on, fresh }: { on: boolean; fresh: boolean }) {
  const [share, setShare] = useState(on && !fresh ? 1 : 0);
  useEffect(() => {
    const t = setTimeout(() => setShare(on ? 1 : 0), fresh ? 200 : 0);
    return () => clearTimeout(t);
  }, [on, fresh]);
  return <FillBar share={share} ms={420} track={colors.border} fill={colors.ink} />;
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
  },
  spacer: { width: minTouchTarget - 4, height: minTouchTarget - 4 },
  center: { flex: 1 },
  centerText: { textAlign: 'center' },
  progress: { flexDirection: 'row', gap: space.xs, paddingHorizontal: space.xl, paddingBottom: space.md },
  seg: { flex: 1 },
  content: { paddingHorizontal: space.xl, paddingTop: space.xs, gap: space.lg, paddingBottom: space.xxl },
  heads: { gap: space.xs },
  footer: { paddingHorizontal: space.xl, paddingBottom: space.md, paddingTop: space.sm, gap: space.xs },
});
