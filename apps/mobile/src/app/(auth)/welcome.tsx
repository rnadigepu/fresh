// Welcome (Bento design). The design's "save ~$46/mo" line is left out: the app has no source for that figure.
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { appConfig } from '@fresh/config';
import type { FoodIcon } from '@fresh/domain';
import { colors, fonts, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { bento, Card, Tag } from '@/components/bento';
import { Button } from '@/components/button';
import { Icon } from '@/components/icons';
import { IconTile } from '@/features/stock/presentation';

const ART: FoodIcon[] = ['lettuce', 'milk', 'carrot', 'eggs', 'cheddar', 'tomato', 'cornbread', 'strawberry'];

export default function Welcome() {
  return (
    <SafeAreaView style={bento.screen} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={bento.between}>
          <View style={bento.row}>
            <View style={styles.logo}>
              <Icon name="fridge" color={colors.lime} size={22} />
            </View>
            <View>
              <AppText style={styles.app}>{appConfig.appName.toUpperCase()}</AppText>
              <AppText variant="mono" color="muted">
                Eat what you buy
              </AppText>
            </View>
          </View>
          <Button label="Sign in" variant="secondary" onPress={() => router.push('/sign-in')} />
        </View>

        <Card>
          <View style={styles.art} aria-hidden>
            {ART.map((icon, i) => (
              <IconTile key={icon} icon={icon} size={64} background={i % 3 === 0 ? colors.lime : colors.tile} />
            ))}
          </View>
          <Pressable accessibilityRole="button" onPress={() => router.push('/pair-screen')} style={bento.row}>
            <View style={styles.round}>
              <Icon name="tablet" color={colors.ink} size={18} />
            </View>
            <View style={bento.flex}>
              <AppText variant="title">Fridge Mode</AppText>
              <AppText variant="caption" color="muted">
                Mount any spare phone
              </AppText>
            </View>
            <Tag text="Live sync" tone="lime" pill />
          </Pressable>
        </Card>

        <View style={styles.heads}>
          <AppText variant="display">Convert a normal fridge to a smart fridge with Fridge Mode</AppText>
          <AppText variant="small" color="muted">
            Maintain inventory from anywhere. Snap a receipt or shelf, track expiry dates, and cook what spoils first.
          </AppText>
        </View>

        <View style={bento.grid}>
          <Card style={bento.half}>
            <View style={bento.between}>
              <View style={[styles.badge, { backgroundColor: colors.tile }]}>
                <Icon name="receipt" color={colors.ink} size={18} />
              </View>
              <AppText variant="mono" color="muted">
                01
              </AppText>
            </View>
            <AppText variant="section">Scan & confirm</AppText>
            <AppText variant="small" color="muted">
              Review every item before it saves.
            </AppText>
          </Card>
          <Card style={[bento.half, { backgroundColor: colors.lime, borderColor: colors.lime }]}>
            <View style={bento.between}>
              <View style={[styles.badge, { backgroundColor: colors.ink }]}>
                <Icon name="recipes" color={colors.lime} size={18} />
              </View>
              <AppText variant="mono">02</AppText>
            </View>
            <AppText variant="section">Cook first</AppText>
            <AppText variant="small">Allergy-checked meals ranked by expiry.</AppText>
          </Card>
        </View>

        <View style={styles.actions}>
          <Button label="Set up your fridge" icon="forward" onPress={() => router.push('/sign-in')} />
          <Button
            label="Take interactive tour"
            variant="secondary"
            leftIcon="play"
            onPress={() => router.push('/tour')}
          />
          <Button
            label="Use this phone as a fridge screen"
            variant="text"
            onPress={() => router.push('/pair-screen')}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.xl, gap: space.lg },
  logo: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  app: { fontFamily: fonts.bodyBold, fontSize: 15, lineHeight: 18 },
  art: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm, paddingVertical: space.sm },
  round: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heads: { gap: space.sm },
  badge: { width: 34, height: 34, borderRadius: radii.sm, alignItems: 'center', justifyContent: 'center' },
  actions: { gap: space.sm },
});
