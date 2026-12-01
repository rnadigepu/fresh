import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { colors, minTouchTarget, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { screenInfo } from '@/features/dev/screen-index';

type Props = { n: number; children?: ReactNode };

// Empty screen used in Milestone 0. Shows which design screen it will become and when.
export function PlaceholderScreen({ n, children }: Props) {
  const s = screenInfo(n);
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        {!s.tab && (
          // Full-screen modals have no back gesture on iOS, so every non-tab placeholder gets a way out.
          <Pressable
            accessibilityRole="button"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            style={styles.back}
          >
            <AppText variant="body" color="basil">
              Back
            </AppText>
          </Pressable>
        )}
        <AppText variant="heading">{s.title}</AppText>
        <View style={styles.card}>
          <AppText variant="caption" color="muted">
            Screen {s.n} of 18 · built in Milestone {s.milestone}
          </AppText>
          <AppText variant="caption" color="muted">
            Design: docs/design/screens/{s.screenshot}
          </AppText>
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  content: { padding: space.xl, gap: space.lg },
  back: { minHeight: minTouchTarget, minWidth: minTouchTarget, justifyContent: 'center', alignSelf: 'flex-start' },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.md,
    padding: space.lg,
    gap: space.xs,
  },
});
