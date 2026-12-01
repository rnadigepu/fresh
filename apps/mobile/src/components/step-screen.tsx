// Layout shared by sign-up steps and the sign-in screens: round back button, "Step N of 4", big title,
// scrolling content, and a footer with the main action.
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { colors, minTouchTarget, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';

type Props = {
  step?: number;
  /** Big heading. Optional for screens that only use a small header label (headerLabel). */
  title?: string;
  /** Small centred label in the header, used instead of "Step N of 4" (for example "Update stock"). */
  headerLabel?: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  onBack?: (() => void) | null; // null hides the back button
};

export function StepScreen({ step, title, headerLabel, subtitle, children, footer, onBack }: Props) {
  const back = onBack === undefined ? (router.canGoBack() ? () => router.back() : null) : onBack;
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          {back ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={back} style={styles.back}>
              <Svg width={22} height={22} viewBox="0 0 24 24" aria-hidden>
                <Path d="M15 5l-7 7 7 7" stroke={colors.ink} strokeWidth={2.4} fill="none" strokeLinecap="round" />
              </Svg>
            </Pressable>
          ) : (
            <View style={styles.backSpacer} />
          )}
          {step || headerLabel ? (
            <AppText variant="body" color="muted" style={styles.stepLabel}>
              {headerLabel ?? `Step ${step} of 4`}
            </AppText>
          ) : null}
          <View style={styles.backSpacer} />
        </View>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {title ? (
            <AppText variant="display" style={styles.title}>
              {title}
            </AppText>
          ) : null}
          {subtitle ? <AppText color="muted">{subtitle}</AppText> : null}
          {children}
        </ScrollView>
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const BACK = 52;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.xl,
    paddingTop: space.sm,
  },
  back: {
    width: BACK,
    height: BACK,
    minWidth: minTouchTarget,
    borderRadius: BACK / 2,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backSpacer: { width: BACK, height: BACK },
  stepLabel: { fontWeight: '600' },
  content: { padding: space.xl, gap: space.lg, paddingBottom: space.xxl },
  title: { fontSize: 34, lineHeight: 40 },
  footer: { paddingHorizontal: space.xl, paddingBottom: space.md, paddingTop: space.sm, gap: space.xs },
});
