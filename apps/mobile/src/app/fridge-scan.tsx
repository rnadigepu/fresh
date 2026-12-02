// Fridge screen > Scan an item (Milestone 7). The back of a mounted phone faces the fridge door, so this opens
// the FRONT camera straight away. Two modes (owner decision 2026-12-02): a receipt (up to 4 photos, top to
// bottom) or a photo of food held up to the camera. A short countdown takes the photo hands-free, with a
// manual shutter as backup. The read result goes to the normal confirmation list; nothing is saved before that.
// Photos are shrunk on the phone, sent once and never stored. The camera is off as soon as this screen closes.
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { normaliseScanResult } from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Chip, ChipRow } from '@/components/chip';
import { setScanHandoff } from '@/features/scan/handoff';
import { readPhotos, shrink, type Photo } from '@/features/scan/scan-flow';

type Mode = 'receipt' | 'fridge';
const COUNTDOWN = 3;

export default function FridgeScan() {
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [mode, setMode] = useState<Mode>('receipt');
  const [ready, setReady] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const capturing = useRef(false);
  const maxPhotos = mode === 'receipt' ? appConfig.limits.maxPhotosPerReceipt : 1;

  // Hands-free: count down once the camera is ready, then take the photo.
  useEffect(() => {
    if (count === null) return;
    if (count === 0) {
      void capture();
      return;
    }
    const t = setTimeout(() => setCount((c) => (c === null ? null : c - 1)), 1000);
    return () => clearTimeout(t);
    // capture is stable enough for this one-shot timer; it reads refs and current state at call time
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  async function capture() {
    if (!camera.current || capturing.current) return;
    capturing.current = true;
    setCount(null);
    setError(null);
    try {
      const pic = await camera.current.takePictureAsync({ quality: 1, shutterSound: false });
      const next = [...photos, await shrink(pic.uri)];
      setPhotos(next);
      if (mode === 'fridge' || next.length >= maxPhotos) await read(next);
    } catch {
      setError('Could not take the photo. Try again.');
    } finally {
      capturing.current = false;
    }
  }

  async function read(list: Photo[]) {
    setReading(true);
    try {
      const { mock, result } = await readPhotos(mode, list);
      // Old front cameras are often blurry: if almost nothing was read, ask for a retake instead.
      if (!mock && normaliseScanResult(result).lines.length === 0) {
        setPhotos([]);
        setError('We could not read much. Hold it flat about 25 cm away, in good light, and try again.');
        return;
      }
      setScanHandoff({ kind: mode, mock, result });
      router.replace(mode === 'receipt' ? '/receipt' : '/scan');
    } catch (e) {
      setPhotos([]);
      setError((e as Error).message);
    } finally {
      setReading(false);
    }
  }

  const close = () => (router.canGoBack() ? router.back() : router.replace('/fridge-screen'));

  if (!permission) return <View style={styles.black} />;
  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.center}>
        <AppText variant="title" style={styles.white}>
          Camera needed
        </AppText>
        <AppText style={styles.white}>The camera is used only while you scan. Photos are never stored.</AppText>
        <Button label="Allow camera" onPress={() => void requestPermission()} />
        <Button label="Back" variant="text" onPress={close} />
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.black}>
      <CameraView
        ref={camera}
        style={StyleSheet.absoluteFill}
        facing="front"
        mirror={false}
        onCameraReady={() => {
          setReady(true);
          setCount(COUNTDOWN);
        }}
      />
      <SafeAreaView style={styles.overlay} edges={['top', 'bottom']}>
        <View style={styles.top}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close camera" onPress={close} style={styles.close}>
            <AppText style={styles.closeText}>✕</AppText>
          </Pressable>
          <ChipRow>
            <Chip
              label="Receipt"
              selected={mode === 'receipt'}
              onPress={() => {
                setMode('receipt');
                setPhotos([]);
              }}
            />
            <Chip
              label="Food"
              selected={mode === 'fridge'}
              onPress={() => {
                setMode('fridge');
                setPhotos([]);
              }}
            />
          </ChipRow>
        </View>

        <View style={styles.tip}>
          <AppText style={styles.tipText}>
            {mode === 'receipt'
              ? `Hold the receipt flat, about 25 cm from the screen, in good light.${photos.length ? ` Part ${photos.length + 1} of up to ${maxPhotos}.` : ''}`
              : 'Hold the food up to the screen, about 25 cm away, in good light.'}
          </AppText>
        </View>

        <View style={styles.bottom}>
          {error ? <AppText style={styles.error}>{error}</AppText> : null}
          {reading ? (
            <View style={styles.row}>
              <ActivityIndicator color={colors.cream} />
              <AppText style={styles.white}>Reading…</AppText>
            </View>
          ) : count !== null && count > 0 ? (
            <Pressable accessibilityRole="button" onPress={() => setCount(null)} style={styles.countBox}>
              <AppText style={styles.count}>{count}</AppText>
              <AppText style={styles.white}>Tap to stop the countdown</AppText>
            </Pressable>
          ) : (
            <View style={styles.row}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Take photo"
                disabled={!ready}
                onPress={() => void capture()}
                style={[styles.shutter, !ready && { opacity: 0.4 }]}
              />
              {mode === 'receipt' && photos.length > 0 ? (
                <Button label={`Read receipt (${photos.length})`} onPress={() => void read(photos)} />
              ) : (
                <Button label="Start countdown" variant="text" onPress={() => setCount(COUNTDOWN)} />
              )}
            </View>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  black: { flex: 1, backgroundColor: colors.ink },
  center: {
    flex: 1,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xl,
    gap: space.lg,
  },
  white: { color: colors.cream },
  overlay: { flex: 1, justifyContent: 'space-between', padding: space.lg },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  close: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { color: colors.cream, fontSize: 20 },
  tip: { backgroundColor: colors.ink, borderRadius: radii.lg, padding: space.md, opacity: 0.85 },
  tipText: { color: colors.cream, textAlign: 'center' },
  bottom: { gap: space.md, alignItems: 'center' },
  error: { color: colors.cream, backgroundColor: colors.tomato, padding: space.md, borderRadius: radii.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  countBox: { alignItems: 'center' },
  count: { color: colors.cream, fontSize: 96, lineHeight: 104, fontWeight: '700' },
  shutter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.cream,
    borderWidth: 6,
    borderColor: colors.butter,
  },
});
