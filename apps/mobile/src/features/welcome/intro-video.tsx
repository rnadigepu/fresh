// The opening videos (owner's own, 2026-12-23, decision 0028). The very first start on this phone plays the 7 s "first
// launch" video; every later start from closed plays the 2 s "daily splash". Then the app shows through: Home with the
// fridge already open when signed in, the welcome screen when signed out. Always to the end, no tap to skip (owner
// 2026-12-21). The first-launch video has sound (owner 2026-12-24); the daily one is silent. The app loads behind it; if it is not ready when the video ends, the last
// frame stays a little longer instead of a spinner. Reduce Motion: a still panda instead of the video.
import { useEffect, useRef, useState } from 'react';
import { Image, Platform, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import * as SplashScreen from 'expo-splash-screen';
import { useVideoPlayer, VideoView } from 'expo-video';
import { introArt } from '@fresh/ui';
import { useHousehold } from '@/features/household/household';
import { useSession } from '@/lib/auth';
import { EASE_OUT, useReducedMotion } from '@/lib/motion';
import { markSeen, seenBefore } from '@/lib/once';

const FIRST_LAUNCH = require('../../../assets/video/first-launch.mp4');
const DAILY = require('../../../assets/video/daily-splash.mp4');
const PANDA = require('../../../assets/mascot/panda-wave.png');
const SEEN = 'first-launch-video';
const FADE_MS = 250;
/** Reduce Motion: how long the still panda shows. */
const STILL_MS = 1000;
/** Longest the last frame waits for the app to load. */
const HOLD_MS = 3000;
/** If a video never starts or never ends, the app still opens. */
const LONGEST_MS = { first: 10000, daily: 5000 };

export function IntroVideo({ onDone }: { onDone: () => void }) {
  const reduced = useReducedMotion();
  const [first, setFirst] = useState<boolean | null>(null);
  const [ended, setEnded] = useState(false);
  const [held, setHeld] = useState(false);
  const leaving = useRef(false);
  const shown = useSharedValue(1);

  const { session, loading: sessionLoading } = useSession();
  const household = useHousehold();
  const mine = !session || (!household.loading && household.userId === session.user.id);
  const ready = !sessionLoading && (mine || !!household.error);

  useEffect(() => {
    void seenBefore(SEEN).then((seen) => setFirst(!seen));
  }, []);

  useEffect(() => {
    if (!ended) return;
    void markSeen(SEEN);
    const t = setTimeout(() => setHeld(true), HOLD_MS);
    return () => clearTimeout(t);
  }, [ended]);

  useEffect(() => {
    if (!ended || !(ready || held) || leaving.current) return;
    leaving.current = true;
    shown.set(
      withTiming(0, { duration: FADE_MS, easing: EASE_OUT }, (done) => {
        if (done) scheduleOnRN(onDone);
      }),
    );
  }, [ended, ready, held, shown, onDone]);

  const style = useAnimatedStyle(() => ({ opacity: shown.get() }));

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.stage, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Welcome. The panda opens the fridge and waves hi."
    >
      {first === null ? null : reduced ? (
        <Still onEnd={() => setEnded(true)} />
      ) : (
        <Film first={first} onEnd={() => setEnded(true)} />
      )}
    </Animated.View>
  );
}

function Film({ first, onEnd }: { first: boolean; onEnd: () => void }) {
  const player = useVideoPlayer(first ? FIRST_LAUNCH : DAILY, (p) => {
    p.loop = false;
    // Sound only on the very first start. Browsers refuse to start a video with sound by themselves, so none there.
    // On iPhone expo-video plays sound even with the silent switch on; it has no setting for that.
    p.muted = !first || Platform.OS === 'web';
    // Never interrupts music or a podcast.
    p.audioMixingMode = 'mixWithOthers';
    p.play();
  });

  useEffect(() => {
    // Again once on screen: on the web the first call comes before the video exists.
    player.play();
    const end = player.addListener('playToEnd', onEnd);
    const bad = player.addListener('statusChange', ({ status }) => {
      if (status === 'error') onEnd();
    });
    const timer = setTimeout(onEnd, first ? LONGEST_MS.first : LONGEST_MS.daily);
    return () => {
      end.remove();
      bad.remove();
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- set up once, when the app opens
  }, []);

  return (
    <VideoView
      player={player}
      style={styles.video}
      contentFit="contain"
      nativeControls={false}
      allowsPictureInPicture={false}
      pointerEvents="none"
      // The phone's own splash screen stays until there is a picture to show.
      onFirstFrameRender={() => void SplashScreen.hideAsync()}
    />
  );
}

function Still({ onEnd }: { onEnd: () => void }) {
  useEffect(() => {
    void SplashScreen.hideAsync();
    const t = setTimeout(onEnd, STILL_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the app opens
  }, []);
  return <Image source={PANDA} style={styles.still} resizeMode="contain" accessibilityIgnoresInvertColors />;
}

const styles = StyleSheet.create({
  // The videos' own turquoise, so no edge shows where a tall screen is longer than the video.
  stage: { backgroundColor: introArt.background, zIndex: 10 },
  // A width and height, not only edges: a video keeps its own size otherwise.
  video: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  still: { flex: 1, width: '60%', alignSelf: 'center' },
});
