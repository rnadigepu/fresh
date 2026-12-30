// Bao moving while the app works (owner's own GIFs, 2026-12-30, decision 0031): crawling for a general wait, stirring
// a pot while recipes are made. The GIFs have the app's turquoise behind Bao (scripts/tint-bao-gifs.mjs), so they
// belong on that colour only; anywhere else use WaitingBao with `panel`. Reduce Motion shows a still picture.
import { Image, StyleSheet, View } from 'react-native';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { useReducedMotion } from '@/lib/motion';

const CLIPS = {
  crawl: {
    moving: require('../../assets/mascot/bao-crawl.gif'),
    still: require('../../assets/mascot/bao-crawl-still.gif'),
    ratio: 560 / 236,
  },
  cook: {
    moving: require('../../assets/mascot/bao-cook.gif'),
    still: require('../../assets/mascot/bao-cook-still.gif'),
    ratio: 1,
  },
} as const;

/** Decorative: the words next to it say what is happening. */
export function BaoClip({ clip, width }: { clip: keyof typeof CLIPS; width: number }) {
  const reduced = useReducedMotion();
  const { moving, still, ratio } = CLIPS[clip];
  return (
    <View
      style={{ width, maxWidth: '100%', aspectRatio: ratio }}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Image source={reduced ? still : moving} style={styles.image} resizeMode="contain" />
    </View>
  );
}

/** Bao crawls back and forth over a short line of text. `panel` puts its own turquoise card behind both. */
export function WaitingBao({ text, panel = false }: { text: string; panel?: boolean }) {
  return (
    <View
      style={[styles.wait, panel && styles.panel]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={text}
      accessibilityLiveRegion="polite"
    >
      <BaoClip clip="crawl" width={260} />
      <AppText variant="small">{text}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  image: { width: '100%', height: '100%' },
  wait: { alignItems: 'center', gap: space.xs },
  panel: { backgroundColor: colors.background, borderRadius: radii.lg, padding: space.lg },
});
