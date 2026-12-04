// Interactive tour (Bento design): three slides, then setting up the fridge. The design's photos could not be
// downloaded, so food pictures and icons fill their place.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import type { FoodIcon } from '@fresh/domain';
import { colors, fonts, minTouchTarget, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { bento, Card, Tag } from '@/components/bento';
import { Button } from '@/components/button';
import { Icon, type IconName } from '@/components/icons';
import { useSession } from '@/lib/auth';
import { IconTile } from '@/features/stock/presentation';

const SLIDES: { tab: string; tag: string; title: string; text: string; icon: IconName; foods: FoodIcon[] }[] = [
  {
    tab: 'Door',
    tag: 'Fridge Mode',
    title: 'Turn any spare phone into a smart fridge door',
    text: 'Mount an old phone on your fridge for one-tap stock updates and front-camera scanning, synced to every phone in your home.',
    icon: 'tablet',
    foods: ['milk', 'lettuce', 'eggs'],
  },
  {
    tab: 'Scan',
    tag: 'Scan & confirm',
    title: 'Snap a receipt or shelf and confirm in seconds',
    text: 'AI lists every item with a confidence score. You always review quantities and expiry dates before anything is saved.',
    icon: 'receipt',
    foods: ['tomato', 'cornbread', 'cheddar'],
  },
  {
    tab: 'Cook',
    tag: 'Cook expiring first',
    title: 'Recipes ranked by what spoils soonest',
    text: 'Recipes with your household’s allergies are filtered out. Tap “I cooked this” to deduct ingredients and track what you saved. Always check labels.',
    icon: 'recipes',
    foods: ['carrot', 'chicken', 'broccoli'],
  },
];

export default function Tour() {
  const { session } = useSession();
  const [i, setI] = useState(0);
  const slide = SLIDES[i]!;
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const last = i === SLIDES.length - 1;

  return (
    <SafeAreaView style={bento.screen} edges={['top', 'bottom']}>
      <View style={styles.page}>
        <View style={bento.between}>
          <Tag text={`Tour · 0${i + 1} / 0${SLIDES.length}`} tone="lime" pill />
          <Button label="Skip tour" variant="text" onPress={leave} />
        </View>
        <Card style={styles.card}>
          <View style={styles.art} aria-hidden>
            <View style={styles.hero}>
              <Icon name={slide.icon} color={colors.lime} size={54} />
            </View>
            <View style={bento.row}>
              {slide.foods.map((f) => (
                <IconTile key={f} icon={f} size={56} background={colors.surface} />
              ))}
            </View>
          </View>
          <AppText variant="mono" color="success">
            {slide.tag}
          </AppText>
          <AppText variant="heading">{slide.title}</AppText>
          <AppText variant="small" color="muted">
            {slide.text}
          </AppText>
        </Card>
        <View style={styles.tabs} accessibilityRole="tablist">
          {SLIDES.map((s, n) => (
            <Pressable
              key={s.tab}
              accessibilityRole="tab"
              accessibilityState={{ selected: n === i }}
              onPress={() => setI(n)}
              style={[styles.tab, n === i && styles.tabOn]}
            >
              <AppText variant="mono" style={{ color: n === i ? colors.onInk : colors.ink, fontFamily: fonts.mono }}>
                {`0${n + 1} · ${s.tab}`}
              </AppText>
            </Pressable>
          ))}
        </View>
        {last && !session ? (
          <Button label="Set up your fridge" icon="forward" onPress={() => router.push('/sign-in')} />
        ) : (
          <Button label={last ? 'Done' : 'Next'} icon="forward" onPress={() => (last ? leave() : setI(i + 1))} />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: space.xl, gap: space.lg },
  card: { flex: 1, justifyContent: 'flex-end' },
  art: {
    flex: 1,
    minHeight: 160,
    borderRadius: radii.lg,
    backgroundColor: colors.tile,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.lg,
  },
  hero: {
    width: 110,
    height: 110,
    borderRadius: 28,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabs: { flexDirection: 'row', gap: space.sm },
  tab: {
    flex: 1,
    minHeight: minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  tabOn: { backgroundColor: colors.ink, borderColor: colors.ink },
});
