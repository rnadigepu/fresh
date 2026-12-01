import { Pressable, StyleSheet, View } from 'react-native';
import { Link } from 'expo-router';
import { colors, minTouchTarget, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { PlaceholderScreen } from '@/components/placeholder-screen';
import { screens } from '@/features/dev/screen-index';

export default function Home() {
  return (
    <PlaceholderScreen n={7}>
      <Link href="/settings" asChild>
        <Pressable accessibilityRole="link" style={styles.row}>
          <AppText>Settings</AppText>
        </Pressable>
      </Link>
      {__DEV__ && (
        <View style={styles.list}>
          <AppText variant="title">Screens still to build (dev only)</AppText>
          {screens
            .filter((s) => s.n === 2 || s.n > 7) // 1 and 3 to 6 are real sign-up screens now
            .map((s) => (
              <Link key={s.n} href={s.href} asChild>
                <Pressable accessibilityRole="link" style={styles.row}>
                  <AppText color="muted">{String(s.n).padStart(2, '0')}</AppText>
                  <AppText>{s.title}</AppText>
                </Pressable>
              </Link>
            ))}
        </View>
      )}
    </PlaceholderScreen>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: minTouchTarget,
    paddingHorizontal: space.lg,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.sm,
  },
});
