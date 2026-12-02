// Scan your fridge (design 06) and Scan your receipt (design 07): take or choose photos, read them on the
// server, then confirm an editable list. Nothing is saved until the person confirms (BRIEF.md).
// Photos are shrunk on the phone, sent once, and never stored anywhere.
import { useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from 'react-native';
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
  type Unit,
} from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Chip, ChipRow } from '@/components/chip';
import { StepScreen } from '@/components/step-screen';
import { TextField } from '@/components/text-field';
import { supabase } from '@/lib/supabase';
import { addDays, localToday } from '@/lib/dates';
import { useStock, type ScanConfirmLine } from '@/features/stock/stock';
import { takeScanHandoff } from '@/features/scan/handoff';
import { useHousehold } from '@/features/household/household';
import { quantityText, Tile, unitLabel } from '@/features/stock/presentation';

type Kind = 'fridge' | 'receipt';
export type Photo = { uri: string; data: string };
/** A scan line plus the ids that make confirming it retry-safe. */
type Row = ScanLine & { key: string; entryId: string; newItemId: string };

const UNITS: Unit[] = ['each', 'g', 'kg', 'ml', 'l'];
const MAX_EDGE = 1600;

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

export async function shrink(uri: string): Promise<Photo> {
  const ref = await ImageManipulator.manipulate(uri).resize({ width: MAX_EDGE }).renderAsync();
  const out = await ref.saveAsync({ base64: true, compress: 0.7, format: SaveFormat.JPEG });
  return { uri: out.uri, data: out.base64 ?? '' };
}

export async function readPhotos(kind: Kind, photos: Photo[]): Promise<{ mock: boolean; result: unknown }> {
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

export function ScanFlow({ kind }: { kind: Kind }) {
  const stock = useStock();
  const { isScreen } = useHousehold();
  const [photos, setPhotos] = useState<Photo[]>([]);
  // A read already done by the fridge screen camera (fridge-scan) starts straight at the confirmation list.
  const [handoff] = useState(() => {
    const h = takeScanHandoff(kind);
    return h ? { mock: h.mock, clean: normaliseScanResult(h.result) } : null;
  });
  const [stage, setStage] = useState<'pick' | 'reading' | 'confirm'>(handoff ? 'confirm' : 'pick');
  const [rows, setRows] = useState<Row[]>(() =>
    (handoff?.clean.lines ?? []).map((l) => ({
      ...l,
      key: randomUUID(),
      entryId: randomUUID(),
      newItemId: randomUUID(),
    })),
  );
  const [mock, setMock] = useState(handoff?.mock ?? false);
  const [meta, setMeta] = useState<{ store: string | null; totalCents: number | null }>({
    store: handoff?.clean.store ?? null,
    totalCents: handoff?.clean.totalCents ?? null,
  });
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const maxPhotos = kind === 'receipt' ? appConfig.limits.maxPhotosPerReceipt : 1;

  async function pick(source: 'camera' | 'library') {
    setError(null);
    const perm =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError(
        source === 'camera'
          ? 'Camera access is off. Turn it on in Settings, or choose a photo instead.'
          : 'Photo access is off. Turn it on in Settings, or take a photo instead.',
      );
      return;
    }
    const options: ImagePicker.ImagePickerOptions = {
      mediaTypes: 'images',
      quality: 1,
      allowsMultipleSelection: kind === 'receipt' && source === 'library',
      selectionLimit: Math.max(1, maxPhotos - photos.length),
    };
    const res =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
    if (res.canceled) return;
    const shrunk = await Promise.all(res.assets.slice(0, maxPhotos - photos.length).map((a) => shrink(a.uri)));
    const next = [...photos, ...shrunk];
    setPhotos(next);
    if (kind === 'fridge') void read(next); // one photo is enough for a fridge
  }

  async function read(list = photos) {
    if (list.length === 0) return;
    setStage('reading');
    setError(null);
    try {
      const { mock: isMock, result } = await readPhotos(kind, list);
      const clean = normaliseScanResult(result);
      setMock(isMock);
      setMeta({ store: clean.store, totalCents: clean.totalCents });
      setRows(clean.lines.map((l) => ({ ...l, key: randomUUID(), entryId: randomUUID(), newItemId: randomUUID() })));
      setStage('confirm');
    } catch (e) {
      setError((e as Error).message);
      setStage('pick');
    }
  }

  const update = (key: string, patch: Partial<ScanLine>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch, needsCheck: false } : r)));
  const remove = (key: string) => setRows((rs) => rs.filter((r) => r.key !== key));
  const addMissing = () => {
    const key = randomUUID();
    setRows((rs) => [
      ...rs,
      {
        key,
        entryId: randomUUID(),
        newItemId: randomUUID(),
        name: '',
        quantity: 1,
        unit: 'each',
        category: 'other',
        confidence: 1,
        priceCents: null,
        expiresInDays: null,
        expiryIsEstimate: false,
        needsCheck: true,
      },
    ]);
    setEditing(key);
  };

  const plans = useMemo(
    () =>
      rows.map((r) => {
        const match = matchExistingItem(r.name, stock.items);
        return { row: r, match, plan: planScanLine(r, match) };
      }),
    [rows, stock.items],
  );

  async function confirm() {
    const valid = plans.filter((p) => p.row.name.trim());
    if (valid.length === 0) return setError('There is nothing to add. Add an item or retake the photo.');
    setBusy(true);
    setError(null);
    const today = localToday();
    const lines: ScanConfirmLine[] = valid.map(({ row, plan }) => ({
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
      router.dismissAll();
      router.navigate(isScreen ? '/fridge-screen' : '/fridge');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const title = kind === 'receipt' ? 'Scan your receipt' : 'Scan your fridge';

  if (stage === 'reading') {
    return (
      <StepScreen title={title}>
        <View style={styles.reading}>
          <ActivityIndicator color={colors.basil} size="large" />
          <AppText color="muted">Reading your {kind === 'receipt' ? 'receipt' : 'photo'}…</AppText>
        </View>
      </StepScreen>
    );
  }

  if (stage === 'pick') {
    return (
      <StepScreen
        title={title}
        headerLabel={kind === 'receipt' ? 'Step 1 of your shop' : undefined}
        subtitle={
          kind === 'receipt'
            ? 'Every item goes into your fridge, so nothing gets forgotten.'
            : 'Take one photo with the fridge door open. You check the list before anything is saved.'
        }
        footer={
          <>
            {kind === 'receipt' && photos.length > 0 ? (
              <Button
                label={`Read receipt (${photos.length} ${photos.length === 1 ? 'photo' : 'photos'})`}
                onPress={() => read()}
              />
            ) : null}
            {photos.length < maxPhotos ? (
              <Button
                label={photos.length ? 'Take another photo' : 'Take a photo'}
                variant={kind === 'receipt' && photos.length > 0 ? 'text' : 'primary'}
                onPress={() => pick('camera')}
              />
            ) : null}
            {photos.length < maxPhotos ? (
              <Button label="Choose from photos" variant="text" onPress={() => pick('library')} />
            ) : null}
          </>
        }
      >
        {photos.length > 0 ? (
          <View style={styles.thumbs}>
            {photos.map((p, i) => (
              <Pressable
                key={p.uri}
                accessibilityRole="button"
                accessibilityLabel={`Remove photo ${i + 1}`}
                onPress={() => setPhotos((ps) => ps.filter((x) => x.uri !== p.uri))}
              >
                <Image source={{ uri: p.uri }} style={styles.thumb} />
              </Pressable>
            ))}
          </View>
        ) : null}
        <View style={styles.tips}>
          <AppText variant="title">Tips for a good scan</AppText>
          <AppText color="muted">
            {kind === 'receipt'
              ? `Lay the receipt flat in good light. Long receipt? Take up to ${maxPhotos} photos, top to bottom.`
              : 'Good light, door wide open, about an arm’s length away.'}
          </AppText>
          <AppText variant="caption" color="muted">
            Photos are read and then discarded. They are never stored.
          </AppText>
        </View>
        {error ? (
          <AppText color="tomato" accessibilityLiveRegion="polite">
            {error}
          </AppText>
        ) : null}
      </StepScreen>
    );
  }

  const checks = rows.filter((r) => r.needsCheck);
  return (
    <StepScreen
      title={title}
      footer={
        <>
          <Button
            label={
              kind === 'receipt'
                ? `Add ${rows.length} ${rows.length === 1 ? 'item' : 'items'} to fridge`
                : 'Confirm list'
            }
            onPress={confirm}
            busy={busy}
            disabled={rows.length === 0}
          />
          <Button
            label="Retake photo"
            variant="text"
            onPress={() => {
              setPhotos([]);
              setRows([]);
              setStage('pick');
            }}
          />
        </>
      }
    >
      {mock ? (
        <View style={styles.mock}>
          <AppText variant="title">Sample result</AppText>
          <AppText>
            AI reading is not connected yet, so these are example items, not what is in your photo. You can still edit
            and add them to try the flow.
          </AppText>
        </View>
      ) : null}

      {kind === 'receipt' && (meta.store || meta.totalCents) ? (
        <AppText color="muted">
          {meta.store ?? 'Receipt'}
          {meta.totalCents ? ` · total $${(meta.totalCents / 100).toFixed(2)}` : ''}
        </AppText>
      ) : null}

      <View style={styles.card}>
        <View style={styles.cardHead}>
          <View style={styles.flex}>
            <AppText variant="title">
              {rows.length} {rows.length === 1 ? 'item' : 'items'} found
            </AppText>
            {checks.length > 0 ? (
              <AppText color="muted" numberOfLines={2}>
                {checks.length} {checks.length === 1 ? 'needs' : 'need'} a quick check:{' '}
                {checks.map((c) => c.name || 'new item').join(', ')}
              </AppText>
            ) : null}
          </View>
          <AppText color="muted">Tap to edit</AppText>
        </View>

        {plans.map(({ row, match, plan }) => (
          <View key={row.key} style={styles.lineWrap}>
            <Pressable
              accessibilityRole="button"
              accessibilityHint="Edit this item"
              onPress={() => setEditing(editing === row.key ? null : row.key)}
              style={styles.line}
            >
              <Tile name={row.name} category={row.category} icon={match?.icon} size={44} />
              <View style={styles.flex}>
                <AppText variant="title" style={styles.name}>
                  {row.name || 'New item'}
                </AppText>
                <AppText variant="caption" color="muted">
                  {plan.kind === 'restock' && match ? `Adds to ${match.name} in your fridge` : 'New in your fridge'}
                  {row.priceCents ? ` · $${(row.priceCents / 100).toFixed(2)}` : ''}
                  {row.expiresInDays !== null ? ` · ${row.expiryIsEstimate ? '~' : ''}${row.expiresInDays} days` : ''}
                </AppText>
              </View>
              {row.needsCheck ? (
                <AppText variant="caption" style={styles.check}>
                  Check
                </AppText>
              ) : null}
              <AppText color="muted" style={styles.qty}>
                {quantityText(toBase(row.quantity, row.unit), dimensionOf(row.unit), row.unit)}
              </AppText>
            </Pressable>
            {editing === row.key ? (
              <LineEditor row={row} onChange={(p) => update(row.key, p)} onRemove={() => remove(row.key)} />
            ) : null}
          </View>
        ))}

        <Button label="Add missing item" variant="text" onPress={addMissing} />
      </View>

      <AppText variant="caption" color="muted">
        Expiry dates marked ~ are estimates for that kind of food. Always check labels for allergens.
      </AppText>
      {error ? (
        <AppText color="tomato" accessibilityLiveRegion="polite">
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
    <View style={styles.editor}>
      <TextField value={row.name} onChangeText={(t) => onChange({ name: t })} placeholder="Name" maxLength={80} />
      <View style={styles.row}>
        <View style={styles.flex}>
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
        </View>
      </View>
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
    </View>
  );
}

const styles = StyleSheet.create({
  reading: { alignItems: 'center', gap: space.lg, paddingVertical: space.xxl },
  thumbs: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  thumb: { width: 96, height: 128, borderRadius: radii.md, backgroundColor: colors.border },
  tips: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: space.lg,
    gap: space.sm,
  },
  mock: { backgroundColor: colors.warnTint, borderRadius: radii.lg, padding: space.lg, gap: space.xs },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: space.lg,
    gap: space.xs,
  },
  cardHead: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, paddingBottom: space.sm },
  lineWrap: { borderTopWidth: 1, borderTopColor: colors.border },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, minHeight: 56 },
  name: { fontSize: 17 },
  check: {
    backgroundColor: colors.warnTint,
    color: colors.ink,
    paddingHorizontal: space.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
    overflow: 'hidden',
    fontWeight: '700',
  },
  qty: { minWidth: 56, textAlign: 'right' },
  editor: { gap: space.sm, paddingBottom: space.md },
  row: { flexDirection: 'row', gap: space.sm },
  flex: { flex: 1 },
});
