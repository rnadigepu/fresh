// Scanning (Bento design): an in-app camera for a receipt or a fridge shelf, then "Confirm scan". Nothing is saved
// until the person confirms (BRIEF.md). Photos are shrunk on the phone, sent once, and never stored anywhere.
// Fridge Mode uses the same screen with the front camera and a hands-free countdown, because the back of a mounted
// phone faces the door. The camera is off as soon as this screen closes.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { randomUUID } from 'expo-crypto';
import { router } from 'expo-router';
import {
  dimensionOf,
  matchExistingItem,
  normaliseScanResult,
  parseQuantity,
  planScanLine,
  toBase,
  type ScanLine,
  type ScanResult,
  type Unit,
} from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, fonts, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { BaoClip, WaitingBao } from '@/components/bao-clip';
import { bento, Card, CheckBox, ListCard, RoundButton, rowStyle, Tag } from '@/components/bento';
import { Button } from '@/components/button';
import { Chip, ChipRow } from '@/components/chip';
import { Icon } from '@/components/icons';
import { staggerIn, tapHaptic, useReducedMotion } from '@/lib/motion';
import { StepScreen } from '@/components/step-screen';
import { TextField } from '@/components/text-field';
import { celebrate } from '@/components/toast';
import { supabase } from '@/lib/supabase';
import { addDays, localToday } from '@/lib/dates';
import { useHousehold } from '@/features/household/household';
import { Panda } from '@/features/welcome/panda';
import { useStock, type ScanConfirmLine } from '@/features/stock/stock';
import { formatMoney, quantityText, unitLabel } from '@/features/stock/presentation';

type Kind = 'fridge' | 'receipt';
type Photo = { uri: string; data: string };
/** A scan line plus the ids that make confirming it retry-safe. */
type Row = ScanLine & { key: string; entryId: string; newItemId: string; included: boolean };

const UNITS: Unit[] = ['each', 'g', 'kg', 'ml', 'l'];
const MAX_EDGE = 1600;
const COUNTDOWN = 3;

const errorText: Record<string, string> = {
  not_signed_in: 'Please sign in again.',
  no_household: 'Set up your household first.',
  bad_request: 'That photo could not be sent. Try another one.',
  photo_too_large: 'That photo is too large. Try again with a smaller one.',
  monthly_limit: 'Your household has reached this month’s scan limit. You can still add items by hand.',
  too_fast: 'That was a lot in a few minutes. Please wait about 10 minutes and try again.',
  could_not_read: 'We could not read that photo. Try again in better light, holding the phone flat.',
  too_many_items: 'That was too much for one scan. Try fewer items, or a shorter part of the receipt.',
  busy: 'Scanning is busy right now. Please try again in a minute.',
  not_configured: 'Scanning is not set up yet. You can still add items by hand.',
  ai_unavailable: 'Scanning is not available right now. Please try again shortly.',
};

async function shrink(uri: string): Promise<Photo> {
  const ref = await ImageManipulator.manipulate(uri).resize({ width: MAX_EDGE }).renderAsync();
  const out = await ref.saveAsync({ base64: true, compress: 0.7, format: SaveFormat.JPEG });
  return { uri: out.uri, data: out.base64 ?? '' };
}

async function readPhotos(kind: Kind, photos: Photo[]): Promise<{ mock: boolean; result: unknown }> {
  const { data, error } = await supabase.functions.invoke('scan', {
    body: { kind, images: photos.map((p) => ({ mediaType: 'image/jpeg', data: p.data })) },
  });
  if (error) {
    let code = 'ai_unavailable';
    try {
      const body = await (error as { context?: Response }).context?.json();
      if (body?.error) code = String(body.error);
    } catch {
      // keep the generic code
    }
    throw new Error(errorText[code] ?? 'Something went wrong. Please try again.');
  }
  return data as { mock: boolean; result: unknown };
}

type Found = { kind: Kind; mock: boolean; clean: ScanResult };

export function ScanScreen({ initial, handsFree = false }: { initial: Kind; handsFree?: boolean }) {
  const [kind, setKind] = useState<Kind>(initial);
  const [found, setFound] = useState<Found | null>(null);
  return found ? (
    <Confirm found={found} onRetake={() => setFound(null)} />
  ) : (
    <Capture kind={kind} onKind={setKind} handsFree={handsFree} onFound={setFound} />
  );
}

const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

// ---------------------------------------------------------------------------
// Camera
// ---------------------------------------------------------------------------
function Capture({
  kind,
  onKind,
  handsFree,
  onFound,
}: {
  kind: Kind;
  onKind: (k: Kind) => void;
  handsFree: boolean;
  onFound: (f: Found) => void;
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const capturing = useRef(false);
  const [ready, setReady] = useState(false);
  const [torch, setTorch] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const maxPhotos = kind === 'receipt' ? appConfig.limits.maxPhotosPerReceipt : 1;

  // Hands-free: count down, then take the photo.
  useEffect(() => {
    if (count === null) return;
    const t = setTimeout(() => {
      if (count <= 1) void capture();
      else setCount(count - 1);
    }, 1000);
    return () => clearTimeout(t);
    // capture reads refs and current state when it runs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  async function take(uris: string[]) {
    const room = Math.max(0, maxPhotos - photos.length);
    const next = [...photos, ...(await Promise.all(uris.slice(0, room).map(shrink)))];
    setPhotos(next);
    // One photo is enough for a shelf; a receipt may need several, so that waits for "Read receipt".
    if (kind === 'fridge' || next.length >= maxPhotos) await read(next);
  }

  async function capture() {
    if (!camera.current || capturing.current) return;
    capturing.current = true;
    setCount(null);
    setError(null);
    try {
      const pic = await camera.current.takePictureAsync({ quality: 1, shutterSound: false });
      await take([pic.uri]);
    } catch {
      setError('Could not take the photo. Try again.');
    } finally {
      capturing.current = false;
    }
  }

  async function upload() {
    setError(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return setError('Photo access is off. Turn it on in Settings, or take a photo instead.');
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      quality: 1,
      allowsMultipleSelection: kind === 'receipt',
      selectionLimit: Math.max(1, maxPhotos - photos.length),
    });
    if (res.canceled) return;
    try {
      await take(res.assets.map((a) => a.uri));
    } catch {
      setError('Could not open that photo. Try another one.');
    }
  }

  async function read(list: Photo[]) {
    setReading(true);
    setError(null);
    try {
      const { mock, result } = await readPhotos(kind, list);
      const clean = normaliseScanResult(result);
      if (!mock && clean.lines.length === 0) {
        setPhotos([]);
        setError('We could not read much. Hold it flat about 25 cm away, in good light, and try again.');
        return;
      }
      onFound({ kind, mock, clean });
    } catch (e) {
      setPhotos([]);
      setError((e as Error).message);
    } finally {
      setReading(false);
    }
  }

  const switchTo = (k: Kind) => {
    onKind(k);
    setPhotos([]);
    setCount(null);
    setError(null);
  };
  const title = kind === 'receipt' ? 'Scan receipt' : 'Scan fridge';
  const granted = permission?.granted === true;
  // Bao waves above "Allow camera": smaller on short phones, and left out where there is no room.
  const { height } = useWindowDimensions();
  const pandaSize = height >= 740 ? 150 : height >= 620 ? 100 : 0;

  return (
    <SafeAreaView style={bento.screen} edges={['top', 'bottom']}>
      <View style={styles.camHead}>
        <RoundButton icon="close" label="Close" onPress={leave} />
        <View style={bento.flex}>
          <AppText variant="section" style={styles.center}>
            {title}
          </AppText>
          <AppText variant="mono" color="muted" style={styles.center}>
            Grocery AI
          </AppText>
        </View>
        {handsFree ? (
          <View style={styles.spacer} />
        ) : (
          <RoundButton
            icon="flash"
            label={torch ? 'Turn light off' : 'Turn light on'}
            tone={torch ? 'lime' : 'surface'}
            disabled={!granted}
            onPress={() => setTorch((t) => !t)}
          />
        )}
      </View>

      <View style={styles.frame}>
        {granted ? (
          <CameraView
            ref={camera}
            style={StyleSheet.absoluteFill}
            facing={handsFree ? 'front' : 'back'}
            mirror={false}
            enableTorch={torch && !handsFree}
            onCameraReady={() => {
              setReady(true);
              if (handsFree) setCount(COUNTDOWN);
            }}
          />
        ) : null}
        <View style={styles.frameInner} pointerEvents="box-none">
          <Tag text={kind === 'receipt' ? 'Align receipt in frame' : 'Fit the shelf in frame'} tone="ink" pill />
          {permission && !granted && !reading ? (
            <View style={styles.ask}>
              {pandaSize > 0 && !error ? <Panda pose="wave" size={pandaSize} /> : null}
              <AppText variant="small" style={styles.center}>
                The camera is used only while you scan. Photos are never stored.
              </AppText>
              <Button label="Allow camera" variant="lime" onPress={() => void requestPermission()} />
            </View>
          ) : null}
          {reading ? (
            <WaitingBao panel text={kind === 'receipt' ? 'Bao is reading your receipt…' : 'Bao is looking at your food…'} />
          ) : count !== null ? (
            <Pressable accessibilityRole="button" onPress={() => setCount(null)} style={styles.counting}>
              <AppText style={styles.count}>{count}</AppText>
              <AppText variant="small" color="onInk">
                Tap to stop the countdown
              </AppText>
            </Pressable>
          ) : error ? (
            <View style={styles.sorry} accessible accessibilityRole="alert">
              {pandaSize > 0 ? <BaoClip clip="sad" width={110} /> : null}
              <AppText variant="small" style={styles.center}>
                {error}
              </AppText>
            </View>
          ) : null}
          <View style={styles.hint}>
            <AppText variant="caption" color="muted" style={styles.center}>
              {photos.length
                ? `${photos.length} of up to ${maxPhotos} parts taken, top to bottom.`
                : 'You always confirm items before anything is saved.'}
            </AppText>
          </View>
        </View>
      </View>

      <View style={styles.modes}>
        {(['receipt', 'fridge'] as const).map((k) => (
          <Pressable
            key={k}
            accessibilityRole="radio"
            accessibilityState={{ checked: kind === k }}
            onPress={() => switchTo(k)}
            style={[styles.mode, kind === k && styles.modeOn]}
          >
            <AppText variant="mono" color={kind === k ? 'lime' : 'ink'}>
              {k === 'receipt' ? 'Receipt' : 'Fridge shelf'}
            </AppText>
          </Pressable>
        ))}
      </View>
      {photos.length > 0 && !reading ? (
        <View style={styles.read}>
          <Button
            label={`Read receipt (${photos.length} ${photos.length === 1 ? 'photo' : 'photos'})`}
            variant="lime"
            onPress={() => void read(photos)}
          />
        </View>
      ) : null}
      <View style={styles.controls}>
        <RoundButton icon="photos" label="Upload from photos" disabled={reading} onPress={upload} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={kind === 'receipt' ? 'Capture receipt' : 'Capture fridge shelf'}
          disabled={!ready || reading}
          onPress={() => void capture()}
          style={[styles.shutter, (!ready || reading) && styles.shutterOff]}
        >
          <Icon name="camera" color={colors.ink} size={28} />
        </Pressable>
        <RoundButton icon="edit" label="Enter by hand" onPress={() => router.push('/add-item')} />
      </View>
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------------------
// Confirm
// ---------------------------------------------------------------------------
const newRow = (l: ScanLine): Row => ({
  ...l,
  key: randomUUID(),
  entryId: randomUUID(),
  newItemId: randomUUID(),
  included: true,
});

function Confirm({ found, onRetake }: { found: Found; onRetake: () => void }) {
  const stock = useStock();
  const { isScreen } = useHousehold();
  const { kind, mock, clean } = found;
  const [rows, setRows] = useState<Row[]>(() => clean.lines.map(newRow));
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const reduced = useReducedMotion();
  // The detected items appear one by one; rows added later by hand appear at once.
  const [firstKeys] = useState(() => new Set(rows.map((r) => r.key)));

  const update = (key: string, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const addMissing = () => {
    const row: Row = {
      ...newRow({
        name: '',
        quantity: 1,
        unit: 'each',
        category: 'other',
        confidence: 1,
        priceCents: null,
        expiresInDays: null,
        expiryIsEstimate: false,
        needsCheck: true,
      }),
    };
    setRows((rs) => [...rs, row]);
    setEditing(row.key);
  };

  const plans = useMemo(
    () =>
      rows.map((r) => {
        const match = matchExistingItem(r.name, stock.items);
        return { row: r, match, plan: planScanLine(r, match) };
      }),
    [rows, stock.items],
  );
  const chosen = plans.filter((p) => p.row.included && p.row.name.trim());

  async function confirm() {
    if (chosen.length === 0) return setError('There is nothing to add. Tick an item, or retake the photo.');
    setBusy(true);
    setError(null);
    const today = localToday();
    const lines: ScanConfirmLine[] = chosen.map(({ row, plan }) => ({
      entryId: row.entryId,
      itemId: plan.kind === 'restock' ? plan.itemId : null,
      newItemId: row.newItemId,
      name: row.name.trim().slice(0, 80),
      category: row.category,
      dimension: plan.kind === 'new' ? plan.dimension : dimensionOf(row.unit),
      displayUnit: plan.kind === 'new' ? plan.displayUnit : row.unit,
      quantityBase: plan.kind === 'restock' ? plan.deltaBase : plan.quantityBase,
      lowThresholdBase: appConfig.stock.defaultLowThresholdByDimension[dimensionOf(row.unit)],
      expiryDate: row.expiresInDays === null ? null : addDays(today, row.expiresInDays),
      priceCents: row.priceCents,
    }));
    try {
      await stock.confirmScan(kind === 'receipt' ? 'bought' : 'scan_confirmed', lines);
      tapHaptic();
      celebrate(`${lines.length} ${lines.length === 1 ? 'item' : 'items'} saved to your fridge`);
      if (router.canDismiss()) router.dismissAll();
      router.navigate(isScreen ? '/fridge-screen' : '/fridge');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <StepScreen
      headerLabel="Confirm scan"
      headerNote={`${rows.length} ${rows.length === 1 ? 'item' : 'items'} detected`}
      headerRight={<RoundButton icon="retry" label="Retake photo" onPress={onRetake} />}
      onBack={onRetake}
      footer={
        <Button
          label={`Confirm & save ${chosen.length} ${chosen.length === 1 ? 'item' : 'items'}`}
          icon="checkCircle"
          onPress={confirm}
          busy={busy}
          disabled={chosen.length === 0}
        />
      }
    >
      <View style={styles.banner}>
        <Icon name="sparkle" color={colors.lime} size={20} />
        <AppText variant="small" color="onInk" style={bento.flex}>
          {mock
            ? 'AI reading is not connected yet. These are example items, not what is in your photo.'
            : 'Review items and confidence scores before saving.'}
        </AppText>
        <AppText variant="mono" color="lime">
          {mock ? 'Sample' : 'AI ready'}
        </AppText>
      </View>

      {kind === 'receipt' && (clean.store || clean.totalCents) ? (
        <AppText variant="small" color="muted">
          {clean.store ?? 'Receipt'}
          {clean.totalCents ? ` · total ${formatMoney(clean.totalCents)}` : ''}
        </AppText>
      ) : null}

      <ListCard>
        {plans.map(({ row, match, plan }, i) => (
          <Animated.View key={row.key} entering={firstKeys.has(row.key) ? staggerIn(i, reduced) : undefined}>
            <View style={rowStyle(i)}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: row.included }}
                accessibilityLabel={`Include ${row.name || 'new item'}`}
                hitSlop={12}
                onPress={() => update(row.key, { included: !row.included })}
              >
                <CheckBox checked={row.included} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityHint="Edit this item"
                onPress={() => setEditing(editing === row.key ? null : row.key)}
                style={bento.flex}
              >
                <AppText variant="title" color={row.included ? 'ink' : 'muted'}>
                  {row.name || 'New item'}
                </AppText>
                <AppText variant="mono" color="muted">
                  {[
                    quantityText(toBase(row.quantity, row.unit), dimensionOf(row.unit), row.unit),
                    row.expiresInDays !== null ? `Exp ${row.expiryIsEstimate ? '~' : ''}${row.expiresInDays}d` : null,
                    row.priceCents ? formatMoney(row.priceCents) : null,
                    plan.kind === 'restock' && match ? 'Adds to stock' : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </AppText>
              </Pressable>
              <Tag
                text={
                  row.needsCheck ? `Check ${Math.round(row.confidence * 100)}%` : `${Math.round(row.confidence * 100)}%`
                }
                tone={row.needsCheck ? 'amber' : 'lime'}
                pill
              />
            </View>
            {editing === row.key ? (
              <LineEditor
                row={row}
                onChange={(p) => update(row.key, { ...p, needsCheck: false })}
                onRemove={() => setRows((rs) => rs.filter((r) => r.key !== row.key))}
              />
            ) : null}
          </Animated.View>
        ))}
      </ListCard>
      <Button label="Add missing item by hand" variant="secondary" leftIcon="plus" onPress={addMissing} />

      <AppText variant="caption" color="muted">
        Dates marked ~ are estimates for that kind of food. Always check labels for allergens.
      </AppText>
      {error ? (
        <AppText variant="small" color="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </StepScreen>
  );
}

function LineEditor({
  row,
  onChange,
  onRemove,
}: {
  row: Row;
  onChange: (p: Partial<ScanLine>) => void;
  onRemove: () => void;
}) {
  const [qty, setQty] = useState(String(row.quantity));
  return (
    <Card style={styles.editor}>
      <TextField value={row.name} onChangeText={(t) => onChange({ name: t })} placeholder="Name" maxLength={80} />
      <TextField
        value={qty}
        onChangeText={(t) => {
          setQty(t);
          const v = parseQuantity(t);
          if (v !== null && v > 0) onChange({ quantity: v });
        }}
        keyboardType="decimal-pad"
        placeholder="Amount"
      />
      <ChipRow>
        {UNITS.map((u) => (
          <Chip
            key={u}
            label={u === 'each' ? 'Items' : unitLabel[u]}
            selected={row.unit === u}
            onPress={() => onChange({ unit: u })}
          />
        ))}
      </ChipRow>
      <Button label="Remove from list" variant="danger" onPress={onRemove} />
    </Card>
  );
}

const styles = StyleSheet.create({
  camHead: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.xl, paddingBottom: space.md },
  spacer: { width: 44 },
  center: { textAlign: 'center' },
  frame: {
    flex: 1,
    marginHorizontal: space.xl,
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  frameInner: { flex: 1, alignItems: 'center', justifyContent: 'space-between', padding: space.xl },
  ask: { alignItems: 'center', gap: space.md },
  sorry: { alignItems: 'center', gap: space.sm, backgroundColor: colors.dangerTint, borderRadius: radii.lg, padding: space.md },
  // A dark card, so the words read over a bright picture.
  counting: { alignItems: 'center', backgroundColor: colors.ink, borderRadius: radii.lg, padding: space.lg },
  count: { fontFamily: fonts.heading, fontSize: 96, lineHeight: 104, color: colors.lime },
  hint: { backgroundColor: colors.tile, borderRadius: radii.md, paddingHorizontal: space.md, paddingVertical: space.sm },
  modes: { flexDirection: 'row', justifyContent: 'center', gap: space.sm, paddingTop: space.lg },
  mode: {
    minHeight: 40,
    justifyContent: 'center',
    borderRadius: radii.pill,
    paddingHorizontal: space.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modeOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  read: { paddingHorizontal: space.xl, paddingTop: space.md },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: space.xl,
    paddingVertical: space.lg,
  },
  shutter: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.lime,
    borderWidth: 4,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // White, not faded yellow: that turns green on turquoise.
  shutterOff: { backgroundColor: colors.surface, opacity: 0.5 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: colors.ink,
    borderRadius: radii.lg,
    padding: space.lg,
  },
  editor: { borderWidth: 0, borderRadius: 0, paddingTop: 0 },
});
