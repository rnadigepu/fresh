// Interactive tour of every main feature (Bento design; six slides since the owner's request 2026-12-23). Swipe, tap a
// dot or press Next. Someone already set up can open each feature straight from its slide with "Try it now". The
// design's photos could not be downloaded, so food pictures and icons fill their place.
import { useMemo, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, type Href } from 'expo-router';
import type { FoodIcon } from '@fresh/domain';
import { colors, minTouchTarget, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { bento, Card, Tag } from '@/components/bento';
import { Button } from '@/components/button';
import { Icon, type IconName } from '@/components/icons';
import { Arrive, FillBar } from '@/components/motion';
import { useHousehold } from '@/features/household/household';
import { IconTile } from '@/features/stock/presentation';
import { useSession } from '@/lib/auth';
import { STAGGER_MS, tickHaptic } from '@/lib/motion';

type Slide = {
  tab: string;
  tag: string;
  title: string;
  text: string;
  icon: IconName;
  foods: FoodIcon[];
  /** Where "Try it now" goes. Pages under Home are returned to; the others open on top. */
  go: { to: Href; page: boolean };
};

const SLIDES: Slide[] = [
  {
    tab: 'Fridge',
    tag: 'Your fridge',
    title: 'Open the door and see what needs eating',
    text: 'Your own fridge on your phone, with the days each food has left. Hold a magnet or the note to move it, and tap + on the door to add your own.',
    icon: 'fridge',
    foods: ['milk', 'lettuce', 'eggs'],
    go: { to: '/', page: true },
  },
  {
    tab: 'Scan',
    tag: 'Scan & confirm',
    title: 'Snap a receipt or shelf and confirm in seconds',
    text: 'AI lists every item with a confidence score. You always review quantities and expiry dates before anything is saved.',
    icon: 'receipt',
    foods: ['tomato', 'cornbread', 'cheddar'],
    go: { to: '/scan', page: false },
  },
  {
    tab: 'Cook',
    tag: 'Cook expiring first',
    title: 'Recipes ranked by what spoils soonest',
    text: 'Recipes with your household’s allergies are filtered out. Tap “I cooked this” to deduct ingredients and track what you saved. Always check labels.',
    icon: 'recipes',
    foods: ['carrot', 'chicken', 'broccoli'],
    go: { to: '/recipes', page: true },
  },
  {
    tab: 'List',
    tag: 'Shopping list',
    title: 'One list the whole household shares',
    text: 'Tick things off as you shop and swipe left to delete. When you are done, scan the receipt to fill the fridge in one go.',
    icon: 'cart',
    foods: ['eggs', 'tomato', 'milk'],
    go: { to: '/shopping', page: true },
  },
  {
    tab: 'Rescued',
    tag: 'Food rescued',
    title: 'See the food and money you kept out of the bin',
    text: 'Everything you cook or use up counts. Money figures are estimates.',
    icon: 'trend',
    foods: ['broccoli', 'cheddar', 'carrot'],
    go: { to: '/savings', page: true },
  },
  {
    tab: 'Door',
    tag: 'Fridge Mode',
    title: 'Turn any spare phone into a smart fridge door',
    text: 'Mount an old phone on your fridge for one-tap stock updates and front-camera scanning, synced to every phone in your home.',
    icon: 'tablet',
    foods: ['lettuce', 'chicken', 'milk'],
    go: { to: '/fridge-screen', page: false },
  },
];

const SWIPE = 48;

export default function Tour() {
  const { session } = useSession();
  const h = useHousehold();
  const [at, setAt] = useState({ i: 0, back: false });
  const { i, back } = at;
  const slide = SLIDES[i]!;
  const last = i === SLIDES.length - 1;
  const setUp = !!session && h.step === 'done' && !h.isScreen;
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const show = (n: number) => {
    if (n === i) return;
    tickHaptic();
    setAt({ i: n, back: n < i });
  };
  const tryIt = () => {
    if (slide.go.page) router.dismissTo(slide.go.to);
    else router.replace(slide.go.to);
  };

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onPanResponderRelease: (_, g) => {
          if (Math.abs(g.dx) < SWIPE) return;
          const step = g.dx < 0 ? 1 : -1;
          tickHaptic();
          setAt((a) => {
            const n = Math.min(SLIDES.length - 1, Math.max(0, a.i + step));
            return n === a.i ? a : { i: n, back: step < 0 };
          });
        },
      }),
    [],
  );

  const pop = (order: number) => ({ delay: 80 + order * STAGGER_MS, ms: 240, scale: 0.8 });

  return (
    <SafeAreaView style={bento.screen} edges={['top', 'bottom']}>
      <View style={styles.page} {...pan.panHandlers}>
        <View style={bento.between}>
          <Tag text={`Explore · 0${i + 1} / 0${SLIDES.length}`} tone="lime" pill />
          <Button label={session ? 'Close' : 'Skip tour'} variant="text" onPress={leave} />
        </View>
        <Card style={styles.card}>
          <Arrive key={slide.tab} ms={260} x={back ? -24 : 24} style={styles.slide}>
            <View style={styles.art} aria-hidden>
              <Arrive {...pop(0)} style={styles.hero}>
                <Icon name={slide.icon} color={colors.lime} size={54} />
              </Arrive>
              <View style={bento.row}>
                {slide.foods.map((f, n) => (
                  <Arrive key={f} {...pop(n + 1)}>
                    <IconTile icon={f} size={56} />
                  </Arrive>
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
          </Arrive>
          {setUp ? <Button label="Try it now" variant="secondary" icon="forward" onPress={tryIt} /> : null}
        </Card>
        <View style={styles.dots} accessibilityRole="tablist">
          {SLIDES.map((s, n) => (
            <Pressable
              key={s.tab}
              accessibilityRole="tab"
              accessibilityState={{ selected: n === i }}
              accessibilityLabel={s.tag}
              onPress={() => show(n)}
              style={styles.dot}
            >
              <FillBar share={n <= i ? 1 : 0} track={colors.border} fill={colors.ink} />
            </Pressable>
          ))}
        </View>
        {last && !session ? (
          <Button label="Set up your fridge" icon="forward" onPress={() => router.push('/sign-in')} />
        ) : (
          <Button label={last ? 'Done' : 'Next'} icon="forward" onPress={() => (last ? leave() : show(i + 1))} />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: space.xl, gap: space.lg },
  card: { flex: 1, overflow: 'hidden' },
  slide: { flex: 1, gap: space.md, justifyContent: 'flex-end' },
  art: {
    flex: 1,
    minHeight: 140,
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
  dots: { flexDirection: 'row', gap: space.xs },
  dot: { flex: 1, minHeight: minTouchTarget, justifyContent: 'center' },
});
