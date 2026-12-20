// "Add a magnet" on the Home fridge door (owner request 2026-12-20, decision 0027). One sheet, three tabs: tap a
// food sticker, type a few words and pick a colour, or take or choose a photo. Magnets taken off the door (like
// "Eat me first") can be put back from the top of the sheet. The door says where each new magnet goes.
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { MAGNET_COLOURS, MAGNET_STICKERS, tidyWord, type CustomMagnet, type FoodIcon, type MagnetColour, type WidgetKind } from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, fridgeArt, magnetColours, minTouchTarget, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Chip, ChipRow } from '@/components/chip';
import { TextField } from '@/components/text-field';
import { CustomMagnetFace, customMagnetPx, stickerTint } from '@/features/home/custom-magnets';
import { addCustomMagnet, addPhotoMagnet, setWidgetHidden } from '@/features/home/fridge-look';
import { IconTile } from '@/features/stock/presentation';
import { successHaptic } from '@/lib/motion';

type Tab = 'sticker' | 'word' | 'photo';
type Draft =
  | { kind: 'sticker'; sticker: FoodIcon }
  | { kind: 'word'; text: string; colour: MagnetColour }
  | { kind: 'photo'; path: string };
const WIDGET_NAMES: Record<WidgetKind, string> = { eat: 'Eat me first' };
const COLOUR_NAMES: Record<MagnetColour, string> = {
  yellow: 'Yellow',
  red: 'Red',
  orange: 'Orange',
  green: 'Green',
  blue: 'Blue',
  purple: 'Purple',
  pink: 'Pink',
  white: 'White',
};

export function AddMagnetSheet({
  householdId,
  hiddenWidgets,
  count,
  frontWidth,
  place,
  onDone,
  onClose,
}: {
  householdId: string;
  /** Widgets taken off the door, which can be put back. */
  hiddenWidgets: WidgetKind[];
  /** How many made magnets are on the door already. */
  count: number;
  /** The fridge front's width in points, to size the preview like the door will. */
  frontWidth: number;
  /** Where a new magnet of this size (in points) should go on the door, as fractions of the front. */
  place: (px: { w: number; h: number }) => { x: number; y: number };
  /** Something was added; the door shows a short message. */
  onDone: (message: string) => void;
  onClose: () => void;
}) {
  const max = appConfig.limits.maxCustomFridgeMagnets;
  const maxWord = appConfig.limits.maxWordMagnetLength;
  const full = count >= max;
  const [tab, setTab] = useState<Tab>('sticker');
  const [word, setWord] = useState('');
  const [colour, setColour] = useState<MagnetColour>('yellow');
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  async function run(key: string, fn: () => Promise<void>, message: string) {
    setBusy(key);
    setProblem(null);
    try {
      await fn();
      successHaptic();
      onDone(message);
      onClose();
    } catch (e) {
      setProblem((e as Error).message);
      setBusy(null);
    }
  }

  // A stand-in with the real shape, so the size (and so the place) matches what the door will draw.
  const sizeOf = (m: Draft) => customMagnetPx({ id: '', x: 0, y: 0, ...m } as CustomMagnet, frontWidth);
  const tidy = tidyWord(word, maxWord);
  const preview: CustomMagnet | null = tidy ? { id: 'preview', kind: 'word', text: tidy, colour, x: 0, y: 0 } : null;
  const previewPx = preview ? sizeOf({ kind: 'word', text: tidy ?? '', colour }) : null;
  const ADDED = 'Added. Hold it to move it.';

  async function photo(from: 'camera' | 'library') {
    setProblem(null);
    const perm =
      from === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setProblem(from === 'camera' ? 'Camera access is off. Turn it on in Settings.' : 'Photo access is off. Turn it on in Settings.');
      return;
    }
    const opts = { mediaTypes: 'images' as const, quality: 1, allowsEditing: true, aspect: [1, 1] as [number, number] };
    const res = from === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    const asset = res.canceled ? null : res.assets[0];
    if (!asset) return;
    const px = sizeOf({ kind: 'photo', path: '' });
    await run(from, () => addPhotoMagnet(householdId, asset, place(px)), ADDED);
  }

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={busy ? undefined : onClose} accessibilityLabel="Close" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.avoid}
        pointerEvents="box-none"
      >
        <View style={styles.sheet} accessibilityViewIsModal>
          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <AppText variant="section">Add a magnet</AppText>
            <AppText variant="small" color="muted">
              Everyone in your household sees it on the fridge door. Hold a magnet to move it, or drag it to the X to
              take it off.
            </AppText>

            {hiddenWidgets.length ? (
              <View style={styles.group}>
                <AppText variant="title">Put back</AppText>
                {hiddenWidgets.map((k) => (
                  <Button
                    key={k}
                    label={`Put back ${WIDGET_NAMES[k]}`}
                    variant="secondary"
                    busy={busy === k}
                    disabled={!!busy}
                    onPress={() => void run(k, () => setWidgetHidden(householdId, k, false), `${WIDGET_NAMES[k]} is back.`)}
                  />
                ))}
              </View>
            ) : null}

            <ChipRow>
              <Chip label="Stickers" selected={tab === 'sticker'} onPress={() => setTab('sticker')} />
              <Chip label="Words" selected={tab === 'word'} onPress={() => setTab('word')} />
              <Chip label="Photo" selected={tab === 'photo'} onPress={() => setTab('photo')} />
            </ChipRow>

            {full ? (
              <AppText variant="small" color="muted">
                {`The door has room for ${max} of your own magnets. Drag one to the X to make room.`}
              </AppText>
            ) : tab === 'sticker' ? (
              <View style={styles.grid}>
                {MAGNET_STICKERS.map((s) => (
                  <Pressable
                    key={s}
                    accessibilityRole="button"
                    accessibilityLabel={`Add ${s} sticker`}
                    disabled={!!busy}
                    onPress={() =>
                      void run(
                        s,
                        () => addCustomMagnet(householdId, { kind: 'sticker', sticker: s }, place(sizeOf({ kind: 'sticker', sticker: s }))),
                        ADDED,
                      )
                    }
                    style={({ pressed }) => [styles.sticker, { backgroundColor: stickerTint(s) }, pressed && styles.pressed]}
                  >
                    <IconTile icon={s} size={44} />
                  </Pressable>
                ))}
              </View>
            ) : tab === 'word' ? (
              <View style={styles.group}>
                <TextField
                  label="Words"
                  value={word}
                  onChangeText={setWord}
                  placeholder="Hi! or Pizza Friday"
                  maxLength={maxWord}
                  editable={!busy}
                  returnKeyType="done"
                />
                <View style={styles.swatches} accessibilityRole="radiogroup">
                  {MAGNET_COLOURS.map((c) => (
                    <Pressable
                      key={c}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: colour === c }}
                      accessibilityLabel={COLOUR_NAMES[c]}
                      onPress={() => setColour(c)}
                      hitSlop={4}
                      style={[styles.swatch, { backgroundColor: magnetColours[c] }, colour === c && styles.swatchOn]}
                    />
                  ))}
                </View>
                {preview && previewPx ? (
                  <View style={styles.preview} aria-hidden>
                    <View style={{ width: previewPx.w, height: previewPx.h }}>
                      <CustomMagnetFace magnet={preview} />
                    </View>
                  </View>
                ) : null}
                <Button
                  label="Put it on the fridge"
                  disabled={!tidy || !!busy}
                  busy={busy === 'word'}
                  onPress={() =>
                    tidy &&
                    previewPx &&
                    void run('word', () => addCustomMagnet(householdId, { kind: 'word', text: tidy, colour }, place(previewPx)), ADDED)
                  }
                />
              </View>
            ) : (
              <View style={styles.group}>
                <AppText variant="small" color="muted">
                  It becomes a round magnet. Only a small copy is kept, for your household only.
                </AppText>
                <Button label="Take a photo" leftIcon="camera" busy={busy === 'camera'} disabled={!!busy} onPress={() => void photo('camera')} />
                <Button
                  label="Choose a photo"
                  leftIcon="photos"
                  variant="secondary"
                  busy={busy === 'library'}
                  disabled={!!busy}
                  onPress={() => void photo('library')}
                />
              </View>
            )}

            {problem ? (
              <AppText variant="small" style={{ color: colors.danger }}>
                {problem}
              </AppText>
            ) : null}
            <Button label="Done" variant="text" disabled={!!busy} onPress={onClose} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const STICKER = 60;
const styles = StyleSheet.create({
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.ink, opacity: 0.45 },
  avoid: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end', padding: space.md, paddingBottom: space.xl },
  sheet: { maxHeight: '88%', borderRadius: radii.xl, backgroundColor: colors.surface },
  body: { gap: space.md, padding: space.xl },
  group: { gap: space.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center' },
  sticker: {
    width: STICKER,
    height: STICKER,
    borderRadius: STICKER / 2,
    borderWidth: 2.5,
    borderColor: fridgeArt.outline,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { transform: [{ scale: 0.94 }] },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  swatch: {
    width: minTouchTarget - 8,
    height: minTouchTarget - 8,
    borderRadius: (minTouchTarget - 8) / 2,
    borderWidth: 2,
    borderColor: colors.border,
  },
  swatchOn: { borderWidth: 3.5, borderColor: fridgeArt.outline },
  preview: { alignItems: 'center', paddingVertical: space.sm },
});
