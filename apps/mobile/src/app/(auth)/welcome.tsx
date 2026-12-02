import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';

export default function Welcome() {
  return (
    <View style={styles.page}>
      {/* Decorative food shapes (design 01). Hidden from screen readers. */}
      <View style={styles.art} aria-hidden>
        <View style={[styles.shape, styles.sun]} />
        <View style={[styles.shape, styles.carton]} />
        <View style={[styles.shape, styles.cheese]} />
        <View style={[styles.shape, styles.lettuce]} />
        <View style={[styles.shape, styles.carrot]} />
      </View>
      <SafeAreaView edges={['bottom']} style={styles.sheet}>
        <AppText variant="display" style={styles.title}>
          Stop throwing out food you already bought.
        </AppText>
        <AppText color="muted">
          Snap a photo, get your list, and see recipes that use up what you already own. Less waste, no more guessing.
        </AppText>
        <View style={styles.tags}>
          <AppText variant="caption" color="basil" style={[styles.tag, { backgroundColor: colors.okTint }]}>
            Shared households
          </AppText>
          <AppText variant="caption" color="tomato" style={[styles.tag, { backgroundColor: colors.alertTint }]}>
            Dietary friendly
          </AppText>
        </View>
        <View style={styles.actions}>
          <Button label="Get started" variant="secondary" onPress={() => router.push('/sign-in')} />
          <Button label="See how it works" variant="text" onPress={() => router.push('/tour')} />
          <Button label="I already have an account" variant="text" onPress={() => router.push('/sign-in')} />
          <Button
            label="Use this phone as a fridge screen"
            variant="text"
            onPress={() => router.push('/pair-screen')}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.tomato },
  art: { flex: 1, overflow: 'hidden' },
  shape: { position: 'absolute' },
  sun: { width: 240, height: 240, borderRadius: 120, backgroundColor: colors.butter, left: -60, top: -50 },
  carton: {
    width: 72,
    height: 50,
    borderRadius: radii.sm,
    backgroundColor: colors.cream,
    right: 60,
    top: 70,
    transform: [{ rotate: '10deg' }],
  },
  cheese: {
    width: 100,
    height: 120,
    borderRadius: radii.md,
    backgroundColor: colors.cream,
    left: 40,
    top: 210,
    transform: [{ rotate: '-10deg' }],
  },
  lettuce: { width: 170, height: 170, borderRadius: 85, backgroundColor: colors.leaf, right: -40, top: 130 },
  carrot: { width: 78, height: 78, borderRadius: 39, backgroundColor: colors.carrot, left: 150, bottom: -30 },
  sheet: {
    backgroundColor: colors.cream,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    paddingHorizontal: space.xl,
    paddingTop: space.xxl,
    gap: space.lg,
  },
  title: { fontSize: 34, lineHeight: 40 },
  tags: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' },
  tag: {
    paddingHorizontal: space.md,
    paddingVertical: space.xs + 2,
    borderRadius: radii.pill,
    overflow: 'hidden',
    fontWeight: '700',
  },
  actions: { gap: space.xs, paddingBottom: space.sm },
});
