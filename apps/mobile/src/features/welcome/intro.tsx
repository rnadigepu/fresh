// The welcome animation (owner requests 2026-12-16 and 2026-12-21, decision 0028): every time the app starts from
// closed, the household's own fridge from Home (its type, colour and magnets; a four-door fridge before anyone has
// chosen) appears on turquoise, its doors swing open with the light on, and the panda pops up inside and waves hi.
// Then the app shows through: Home with the fridge already open when signed in, the welcome screen when signed out.
// It is drawn live, not a video, so it is sharp on every screen and always the same fridge as Home.
// It always plays to the end (no tap to skip, owner 2026-12-21). Reduce Motion: no swing, pop or wave; the doors
// fade and the panda fades in. The app loads behind it.
import { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import * as SplashScreen from 'expo-splash-screen';
import { colors, fridgeArt, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { useHousehold } from '@/features/household/household';
import { FridgeDoor } from '@/features/home/fridge-door';
import { loadFridgeLook, useFridgeLook } from '@/features/home/fridge-look';
import { Bubbles } from '@/features/welcome/bubbles';
import { useSession } from '@/lib/auth';
import { EASE_OUT, useReducedMotion } from '@/lib/motion';

const PANDA = require('../../../assets/mascot/panda-wave.png');
const PANDA_RATIO = 420 / 440;
/** Height of the fridge for its width, like the fridge on Home. */
const FRIDGE_RATIO = 1.35;
const FRIDGE_MAX = 340;
const OUTLINE = 3;
const RADIUS = 28;
const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);
/** Longest wait for the household's fridge look before playing with the fallback fridge. */
const WAIT_MS = 1500;
/**
 * How far the doors swing (of the Home fridge's full open): part way, so they stay in view at the sides like a real
 * open fridge. Under Reduce Motion they fade away instead.
 */
const DOORS_OPEN = 0.82;

/** When each beat starts and how long it runs, in ms from the start. */
const BEAT = {
  fade: 250,
  enter: 450,
  doorsAt: 800,
  doors: 950,
  pandaAt: 1550,
  waveAt: 1950,
  wave: 260,
  leaveAt: 4300,
  leave: 300,
};
const STILL = { doors: 350, pandaAt: 900, leaveAt: 2600 };

export function Intro({ onDone }: { onDone: () => void }) {
  const reduced = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const { session, loading: sessionLoading } = useSession();
  const household = useHousehold();
  const fridge = useFridgeLook();
  const hid = household.household?.id ?? null;

  // Play with the household's own fridge when it can be known quickly; never wait longer than WAIT_MS.
  const lookKnown = !hid || (fridge.householdId === hid && !fridge.loading);
  const ready = !sessionLoading && (!session || (!household.loading && lookKnown));
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    if (hid && fridge.householdId !== hid) void loadFridgeLook(hid);
  }, [hid, fridge.householdId]);
  useEffect(() => {
    const t = setTimeout(() => setWaited(true), WAIT_MS);
    return () => clearTimeout(t);
  }, []);
  const go = ready || waited;

  const fw = Math.min(width - space.xl * 2, FRIDGE_MAX, (height * 0.62) / FRIDGE_RATIO);
  const fh = fw * FRIDGE_RATIO;
  const pandaW = fw * 0.68;
  const pandaH = pandaW * PANDA_RATIO;

  const shown = useSharedValue(0);
  const enter = useSharedValue(0);
  const door = useSharedValue(0);
  const pop = useSharedValue(0);
  const wave = useSharedValue(0);
  const started = useRef(false);

  useEffect(() => {
    if (!go || started.current) return;
    started.current = true;
    void SplashScreen.hideAsync();
    const t = (to: number, duration: number) => withTiming(to, { duration, easing: EASE_IN_OUT });
    shown.set(withTiming(1, { duration: BEAT.fade, easing: EASE_OUT }));
    enter.set(withTiming(1, { duration: reduced ? BEAT.fade : BEAT.enter, easing: EASE_OUT }));
    door.set(withDelay(BEAT.doorsAt, t(reduced ? 1 : DOORS_OPEN, reduced ? STILL.doors : BEAT.doors)));
    pop.set(
      reduced
        ? withDelay(STILL.pandaAt, withTiming(1, { duration: BEAT.fade, easing: EASE_OUT }))
        : withDelay(BEAT.pandaAt, withSpring(1, { duration: 550, dampingRatio: 0.55 })),
    );
    if (!reduced) {
      wave.set(
        withDelay(
          BEAT.waveAt,
          withSequence(t(-9, BEAT.wave), t(9, BEAT.wave), t(-9, BEAT.wave), t(9, BEAT.wave), t(0, BEAT.wave)),
        ),
      );
    }
    shown.set(
      withDelay(
        reduced ? STILL.leaveAt : BEAT.leaveAt,
        withTiming(0, { duration: BEAT.leave, easing: EASE_OUT }, (done) => {
          if (done) scheduleOnRN(onDone);
        }),
      ),
    );
  }, [go, reduced, shown, enter, door, pop, wave, onDone]);

  const stage = useAnimatedStyle(() => ({ opacity: shown.get() }));
  const box = useAnimatedStyle(() => ({
    opacity: enter.get(),
    transform: reduced
      ? []
      : [
          { translateY: interpolate(enter.get(), [0, 1], [18, 0]) },
          { scale: interpolate(enter.get(), [0, 1], [0.95, 1]) },
        ],
  }));
  const panda = useAnimatedStyle(() => ({
    opacity: interpolate(pop.get(), [0, 0.4], [0, 1], 'clamp'),
    transform: reduced
      ? []
      : [
          { translateY: interpolate(pop.get(), [0, 1], [pandaH * 0.3, 0]) },
          { scale: interpolate(pop.get(), [0, 1], [0.85, 1]) },
          { rotate: `${wave.get()}deg` },
        ],
  }));
  const hi = useAnimatedStyle(() => ({
    opacity: interpolate(pop.get(), [0.6, 1], [0, 1], 'clamp'),
    transform: reduced ? [] : [{ scale: interpolate(pop.get(), [0.6, 1], [0.7, 1], 'clamp') }],
  }));

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.stage, stage]}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Welcome. The panda opens the fridge and waves hi."
    >
      <Bubbles />
      {go ? (
        <Animated.View style={[{ width: fw, height: fh }, box]} importantForAccessibility="no-hide-descendants">
          <View style={styles.inside}>
            <View style={styles.light} />
            <View style={[styles.shelf, { top: fh * 0.36 }]} />
          </View>
          <Animated.View
            style={[styles.panda, { width: pandaW, height: pandaH, left: (fw - pandaW) / 2, bottom: fh * 0.05 }, panda]}
          >
            <Image source={PANDA} style={styles.fill} resizeMode="contain" accessibilityIgnoresInvertColors />
          </Animated.View>
          <FridgeDoor
            door={door}
            look={fridge.look}
            name=""
            onOpen={() => {}}
            showcase
            fallbackStyle="four_top_freezer"
          />
          <Animated.View style={[styles.hi, { top: fh * 0.3, right: fw * 0.1 }, hi]}>
            <AppText variant="section">Hi!</AppText>
          </Animated.View>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stage: { backgroundColor: colors.background, zIndex: 10, alignItems: 'center', justifyContent: 'center' },
  inside: {
    ...StyleSheet.absoluteFill,
    borderRadius: RADIUS,
    borderWidth: OUTLINE,
    borderColor: fridgeArt.outline,
    backgroundColor: fridgeArt.inside,
    overflow: 'hidden',
  },
  // The fridge light along the top, warm like the glow as the doors open.
  light: { position: 'absolute', top: 0, left: 0, right: 0, height: space.xl, backgroundColor: fridgeArt.glow },
  shelf: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: OUTLINE * 2,
    backgroundColor: fridgeArt.handle,
    borderTopWidth: OUTLINE,
    borderColor: fridgeArt.outline,
  },
  panda: { position: 'absolute', transformOrigin: 'bottom center' },
  fill: { width: '100%', height: '100%' },
  hi: {
    position: 'absolute',
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: radii.pill,
    borderWidth: OUTLINE,
    borderColor: fridgeArt.outline,
    backgroundColor: colors.surface,
  },
});
