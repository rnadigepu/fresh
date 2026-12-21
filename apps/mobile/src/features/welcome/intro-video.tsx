// The welcome video (owner request 2026-12-16): every time the app starts from closed, the panda opens the fridge and
// waves, full screen, then the app shows through: Home with the fridge already open when signed in, the welcome
// screen when signed out. Tap anywhere to skip. It plays with sound (owner 2026-12-16). With Reduce Motion on, the video is skipped and the
// waving panda shows for a moment instead. The app loads behind it, so it costs no waiting time.
import { useEffect, useRef } from 'react';
import { Image, Platform, Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import * as SplashScreen from 'expo-splash-screen';
import { useVideoPlayer, VideoView } from 'expo-video';
import { colors } from '@fresh/ui';
import { EASE_OUT, useReducedMotion } from '@/lib/motion';

const VIDEO = require('../../../assets/video/welcome.mp4');
const PANDA = require('../../../assets/mascot/panda-wave.png');
const FADE_MS = 250;
/** Reduce Motion: how long the still panda shows. */
const STILL_MS = 1000;
/** If the video never starts or never ends, the app still opens. */
const LONGEST_MS = 8000;

export function IntroVideo({ onDone }: { onDone: () => void }) {
  const reduced = useReducedMotion();
  const shown = useSharedValue(0);
  const leaving = useRef(false);
  const player = useVideoPlayer(reduced ? null : VIDEO, (p) => {
    p.loop = false;
    // Browsers refuse to start a video with sound by itself, so the web preview stays muted. On a phone, other
    // audio (music, a podcast) dips while the panda plays rather than stopping.
    p.muted = Platform.OS === 'web';
    p.audioMixingMode = 'duckOthers';
    p.play();
  });

  const leave = () => {
    if (leaving.current) return;
    leaving.current = true;
    shown.set(
      withTiming(0, { duration: FADE_MS, easing: EASE_OUT }, (done) => {
        if (done) scheduleOnRN(onDone);
      }),
    );
  };

  useEffect(() => {
    void SplashScreen.hideAsync();
    // Again once on screen: on the web the first call comes before the video exists.
    if (!reduced) player.play();
    shown.set(withTiming(1, { duration: FADE_MS, easing: EASE_OUT }));
    const sub = player.addListener('playToEnd', leave);
    const bad = player.addListener('statusChange', ({ status }) => {
      if (status === 'error') leave();
    });
    const timer = setTimeout(leave, reduced ? STILL_MS : LONGEST_MS);
    return () => {
      sub.remove();
      bad.remove();
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- set up once, when the app opens
  }, []);

  const style = useAnimatedStyle(() => ({ opacity: shown.get() }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.stage, style]}>
      <Pressable
        style={StyleSheet.absoluteFill}
        accessibilityRole="button"
        accessibilityLabel="Welcome video. Tap to skip"
        onPress={leave}
      >
        {reduced ? (
          <Image source={PANDA} style={styles.still} resizeMode="contain" accessibilityIgnoresInvertColors />
        ) : (
          <VideoView
            player={player}
            style={styles.video}
            contentFit="contain"
            nativeControls={false}
            allowsPictureInPicture={false}
            pointerEvents="none"
          />
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // The video's room is recoloured to the app's turquoise (scripts/tint-welcome-video.mjs), so the stage matches it.
  stage: { backgroundColor: colors.background, zIndex: 10 },
  // A width and height, not only edges: a video keeps its own size otherwise.
  video: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  still: { flex: 1, width: '60%', alignSelf: 'center' },
});
