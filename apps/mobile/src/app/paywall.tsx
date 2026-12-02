// Upgrade (Bento design). The price and trial are shown only (owner decision 2026-12-03): no payment is taken until
// store subscriptions exist, and everything is free for now, including unlimited scans.
import { Alert, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { appConfig } from '@fresh/config';
import { colors, fonts, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { bento, Card, Tag } from '@/components/bento';
import { Button } from '@/components/button';
import { Icon } from '@/components/icons';
import { StepScreen } from '@/components/step-screen';

const PLAN = `${appConfig.appName} Family`;
const FEATURES = [
  'Unlimited fridge and receipt AI scans',
  `Up to ${appConfig.household.maxPeople} household allergy profiles`,
  'Always-on Fridge Mode door display',
];

export default function Upgrade() {
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const start = () =>
    Alert.alert(
      'Not available yet',
      'Subscriptions and trials are coming soon. While we test, everything in the app is free, including unlimited scans. Nothing is charged.',
    );
  return (
    <StepScreen
      onBack={close}
      backIcon="close"
      headerRight={<Tag text={PLAN} tone="lime" pill />}
      title="Pays for itself with one saved bag of greens"
      subtitle="Keep the whole household synced, scan receipts with AI, and run Fridge Mode on any spare phone."
      footer={
        <>
          <Button label={`Start ${appConfig.plans.trialDays}-day free trial`} icon="forward" onPress={start} />
          <AppText variant="caption" color="muted" style={styles.center}>
            Coming soon. No card charged today.
          </AppText>
        </>
      }
    >
      <View style={styles.plan}>
        <View style={bento.between}>
          <View>
            <AppText variant="mono" color="lime">
              Planned price
            </AppText>
            <AppText variant="section" color="onInk">
              {PLAN}
            </AppText>
          </View>
          <View style={styles.right}>
            <AppText style={styles.price} color="onInk">
              {appConfig.plans.monthlyPrice}
            </AppText>
            <AppText variant="mono" color="onInkMuted">
              / month
            </AppText>
          </View>
        </View>
        <View style={styles.line} />
        {FEATURES.map((f) => (
          <View key={f} style={bento.row}>
            <Icon name="checkCircle" color={colors.lime} size={18} />
            <AppText variant="small" color="onInk" style={bento.flex}>
              {f}
            </AppText>
          </View>
        ))}
      </View>
      <Card>
        <View style={bento.between}>
          <View style={bento.flex}>
            <AppText variant="section">Free while we test</AppText>
            <AppText variant="caption" color="muted">
              Every feature, unlimited scans
            </AppText>
          </View>
          <AppText variant="mono" style={styles.free}>
            $0
          </AppText>
        </View>
      </Card>
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  plan: { backgroundColor: colors.ink, borderRadius: radii.xl, padding: space.xl, gap: space.md },
  right: { alignItems: 'flex-end' },
  price: { fontFamily: fonts.heading, fontSize: 26, lineHeight: 32 },
  line: { height: 1, backgroundColor: colors.panelRaised },
  free: { fontSize: 14 },
});
