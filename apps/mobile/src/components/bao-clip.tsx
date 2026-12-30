// Bao moving (owner's own GIFs, 2026-12-30). While the app works (decision 0031): crawling for a general wait,
// stirring a pot while recipes are made. Moods (decision 0032): see-through, so they sit on any light colour; they play
// twice and then rest, except the wave on the welcome page, which goes on (scripts/prepare-bao-moods.mjs). Keep to one moving Bao per screen. The two waiting GIFs have the app's turquoise behind Bao (scripts/tint-bao-gifs.mjs), so they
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
  wave: {
    moving: require('../../assets/mascot/bao-wave.gif'),
    still: require('../../assets/mascot/bao-wave-still.gif'),
    ratio: 1,
  },
  yum: {
    moving: require('../../assets/mascot/bao-yum.gif'),
    still: require('../../assets/mascot/bao-yum-still.gif'),
    ratio: 1,
  },
  celebrate: {
    moving: require('../../assets/mascot/bao-celebrate.gif'),
    still: require('../../assets/mascot/bao-celebrate-still.gif'),
    ratio: 1,
  },
  sad: {
    moving: require('../../assets/mascot/bao-sad.gif'),
    still: require('../../assets/mascot/bao-sad-still.gif'),
    ratio: 1,
  },
  sleeping: {
    moving: require('../../assets/mascot/bao-sleeping.gif'),
    still: require('../../assets/mascot/bao-sleeping-still.gif'),
    ratio: 1,
  },
  curious: {
    moving: require('../../assets/mascot/bao-curious.gif'),
    still: require('../../assets/mascot/bao-curious-still.gif'),
    ratio: 1,
  },
  surprised: {
    moving: require('../../assets/mascot/bao-surprised.gif'),
    still: require('../../assets/mascot/bao-surprised-still.gif'),
    ratio: 1,
  },
} as const;

export type BaoClipName = keyof typeof CLIPS;

/** Decorative: the words next to it say what is happening. `hold` keeps him still while another Bao moves. */
export function BaoClip({ clip, width, hold = false }: { clip: BaoClipName; width: number; hold?: boolean }) {
  const reduced = useReducedMotion();
  const { moving, still, ratio } = CLIPS[clip];
  return (
    <View
      style={{ width, maxWidth: '100%', aspectRatio: ratio }}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Image source={reduced || hold ? still : moving} style={styles.image} resizeMode="contain" />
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
