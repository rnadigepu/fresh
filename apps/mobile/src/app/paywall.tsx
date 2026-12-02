// Upgrade (design 15). Prices are placeholders from packages/config and no payment is taken: real store
// subscriptions need the app's own build (after Apple Developer enrolment). Everything is free for now, and
// scans are unlimited (owner decision 2026-12-02).
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { appConfig } from '@fresh/config';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';

const FEATURES = [
  'Unlimited fridge scans',
  'Shared household inventory',
  'Diet and allergy filters for everyone',
  'Low-stock and expiry alerts',
];

type Plan = 'yearly' | 'monthly';

export default function Paywall() {
  const [plan, setPlan] = useState<Plan>('yearly');
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const start = () =>
    Alert.alert(
      'Not available yet',
      'Subscriptions are coming soon. While we test, everything in the app is free, including unlimited scans.',
    );

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View aria-hidden style={styles.circleBig} />
      <View aria-hidden style={styles.circleSun} />
      <View style={styles.top}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} style={styles.close}>
          <Svg width={20} height={20} viewBox="0 0 24 24" aria-hidden>
            <Path d="M6 6l12 12M18 6L6 18" stroke={colors.cream} strokeWidth={2.6} strokeLinecap="round" />
          </Svg>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="display" style={styles.title}>
          Waste less.{'\n'}Cook more.
        </AppText>
        <AppText style={styles.sub}>Unlock the full kitchen for your whole household.</AppText>

        <View style={styles.features}>
          {FEATURES.map((f) => (
            <View key={f} style={styles.feature}>
              <View style={styles.tick}>
                <Svg width={14} height={14} viewBox="0 0 24 24" aria-hidden>
                  <Path
                    d="M5 12.5l4.5 4.5L19 7.5"
                    stroke={colors.ink}
                    strokeWidth={3}
                    fill="none"
                    strokeLinecap="round"
                  />
                </Svg>
              </View>
              <AppText style={styles.featureText}>{f}</AppText>
            </View>
          ))}
        </View>

        <View style={styles.plans}>
          <PlanCard
            label="Yearly"
            price={appConfig.plans.yearlyPrice}
            per="per year"
            badge="Best value"
            selected={plan === 'yearly'}
            onPress={() => setPlan('yearly')}
          />
          <PlanCard
            label="Monthly"
            price={appConfig.plans.monthlyPrice}
            per="per month"
            selected={plan === 'monthly'}
            onPress={() => setPlan('monthly')}
          />
        </View>

        <View style={styles.freeNote}>
          <AppText style={styles.freeText}>Free while we test: every feature, unlimited scans.</AppText>
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <Button label="Start free trial" onPress={start} />
        <AppText style={styles.legal}>
          Cancel anytime in your store settings. Restore purchase · Terms · Privacy
        </AppText>
      </View>
    </SafeAreaView>
  );
}

function PlanCard({
  label,
  price,
  per,
  badge,
  selected,
  onPress,
}: {
  label: string;
  price: string;
  per: string;
  badge?: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${label}, ${price} ${per}`}
      onPress={onPress}
      style={[styles.plan, selected && styles.planOn]}
    >
      {badge ? (
        <View style={styles.badge}>
          <AppText style={styles.badgeText}>{badge}</AppText>
        </View>
      ) : null}
      <AppText style={styles.planLabel}>{label}</AppText>
      <AppText variant="heading" style={styles.planPrice}>
        {price}
      </AppText>
      <AppText style={styles.planLabel}>{per}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.forest, overflow: 'hidden' },
  circleBig: {
    position: 'absolute',
    right: -110,
    top: -110,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: colors.basil,
  },
  circleSun: {
    position: 'absolute',
    left: -90,
    top: 140,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: colors.butter,
  },
  top: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: space.xl, paddingTop: space.sm },
  close: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.forestRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { padding: space.xl, paddingTop: space.xxl * 2, gap: space.lg },
  title: { color: colors.cream, fontSize: 44, lineHeight: 52 },
  sub: { color: colors.cream, fontSize: 18, lineHeight: 26 },
  features: { gap: space.md, paddingVertical: space.sm },
  feature: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  tick: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.butter,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: { color: colors.cream, fontSize: 17 },
  plans: { flexDirection: 'row', gap: space.md, paddingTop: space.md },
  plan: {
    flex: 1,
    borderRadius: radii.lg + 4,
    borderWidth: 2,
    borderColor: colors.basil,
    padding: space.lg,
    gap: space.xs,
  },
  planOn: { borderColor: colors.butter, backgroundColor: colors.basil },
  badge: {
    position: 'absolute',
    top: -14,
    left: space.lg,
    backgroundColor: colors.butter,
    borderRadius: radii.pill,
    paddingHorizontal: space.md,
    paddingVertical: 2,
  },
  badgeText: { fontWeight: '700', fontSize: 14 },
  planLabel: { color: colors.cream },
  planPrice: { color: colors.cream, fontSize: 24, lineHeight: 30 },
  freeNote: { backgroundColor: colors.forestRaised, borderRadius: radii.lg, padding: space.lg },
  freeText: { color: colors.cream, fontWeight: '700' },
  footer: { paddingHorizontal: space.xl, paddingBottom: space.md, gap: space.sm },
  legal: { color: colors.cream, textAlign: 'center', fontSize: 14, opacity: 0.85 },
});
