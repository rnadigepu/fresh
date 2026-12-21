// What the magnets people make look like on the Home fridge door (owner request 2026-12-20, decision 0027): a retro
// magnet cut to its own shape (2026-12-21, retro-magnets.tsx), an older food sticker on a round magnet, words on a coloured toy-letter magnet, or a round photo. All share the door's
// dark cartoon outline. fridge-door.tsx places, moves and removes them; rules live in @fresh/domain.
import { Image, StyleSheet, View } from 'react-native';
import { foodColourFor, type CustomMagnet, type FoodIcon } from '@fresh/domain';
import { colors, fonts, foodTints, fridgeArt, magnetColours } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { CHARM_NAMES, RetroMagnet } from '@/features/home/retro-magnets';
import { IconTile } from '@/features/stock/presentation';

/** How big a made magnet is on a fridge front `frontW` points wide. Words grow with their length, up to a limit. */
export function customMagnetPx(m: CustomMagnet, frontW: number): { w: number; h: number } {
  if (m.kind === 'charm') {
    const s = Math.round(Math.min(76, Math.max(54, frontW * 0.19)));
    return { w: s, h: s };
  }
  if (m.kind === 'sticker') {
    const s = Math.round(Math.min(68, Math.max(48, frontW * 0.16)));
    return { w: s, h: s };
  }
  if (m.kind === 'photo') {
    const s = Math.round(Math.min(84, Math.max(56, frontW * 0.2)));
    return { w: s, h: s };
  }
  const w = Math.round(Math.min(frontW * 0.6, Math.max(64, [...m.text].length * 10 + 30)));
  return { w, h: 40 };
}

/** A sticker's own soft colour, the same tint the food has everywhere else in the app. */
export const stickerTint = (icon: FoodIcon): string => foodTints[foodColourFor(icon)];

/** Words for screen readers. */
export function customMagnetLabel(m: CustomMagnet): string {
  if (m.kind === 'charm') return `${CHARM_NAMES[m.charm]} magnet`;
  if (m.kind === 'sticker') return `${m.sticker.replace(/-/g, ' ')} sticker magnet`;
  if (m.kind === 'word') return `Word magnet: ${m.text}`;
  return 'Photo magnet';
}

export function CustomMagnetFace({ magnet, url, px = 56 }: { magnet: CustomMagnet; url?: string; px?: number }) {
  if (magnet.kind === 'charm') {
    return (
      <View style={styles.charm}>
        <RetroMagnet charm={magnet.charm} size={px} />
      </View>
    );
  }
  if (magnet.kind === 'sticker') {
    return (
      <View style={[styles.round, { backgroundColor: stickerTint(magnet.sticker) }]}>
        <IconTile icon={magnet.sticker} size={Math.round(px * 0.8)} />
      </View>
    );
  }
  if (magnet.kind === 'photo') {
    return (
      <View style={[styles.round, styles.photo]}>
        {url ? <Image source={{ uri: url }} accessibilityIgnoresInvertColors style={StyleSheet.absoluteFill} /> : null}
      </View>
    );
  }
  return (
    <View style={[styles.word, { backgroundColor: magnetColours[magnet.colour] }]}>
      <AppText
        style={styles.wordText}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
        maxFontSizeMultiplier={1.1}
      >
        {magnet.text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  round: {
    flex: 1,
    borderRadius: 999,
    borderWidth: 2.5,
    borderColor: fridgeArt.outline,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: { backgroundColor: colors.tile },
  charm: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  word: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 2.5,
    borderColor: fridgeArt.outline,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordText: { fontFamily: fonts.heading, fontSize: 17, color: colors.ink },
});
