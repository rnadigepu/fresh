// Fridge screen mode (design 18, Milestone 7): the home screen of a paired old phone on the fridge door.
// Always on (keep awake), dims at night until touched, shifts a few pixels every few minutes against burn-in,
// shows whether it is synced, and keeps edits made while offline. No health details are shown here.
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import {
  bestMatchReason,
  burnInOffset,
  fridgeScreenSummary,
  isNight,
  rankRecipes,
  stepFor,
  syncState,
  toBase,
  withPending,
} from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { signOut } from '@/lib/auth';
import { localToday } from '@/lib/dates';
import { useHousehold } from '@/features/household/household';
import { useRecipes } from '@/features/recipes/recipes';
import { heartbeat } from '@/features/screen/pairing';
import { usePendingChanges } from '@/features/screen/pending';
import { quantityText, Tile } from '@/features/stock/presentation';
import { useStock, type Item } from '@/features/stock/stock';

const TICK_MS = 15_000;
const HEARTBEAT_MS = 5 * 60_000;
const WAKE_MS = 2 * 60_000;

export default function FridgeScreen() {
  useKeepAwake();
  const h = useHousehold();
  const s = useStock();
  const r = useRecipes();
  const q = usePendingChanges();
  const [now, setNow] = useState(() => Date.now());
  const [startedAt] = useState(() => Date.now());
  const [awakeUntil, setAwakeUntil] = useState(0);

  // Clock, night dimming and burn-in shift all follow this tick.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(t);
  }, []);

  // Tell the owner's phone this screen is alive, and refresh in case a live update was missed.
  const { refresh } = s;
  useEffect(() => {
    void heartbeat();
    const t = setInterval(() => {
      void heartbeat();
      void refresh();
    }, HEARTBEAT_MS);
    return () => clearInterval(t);
  }, [refresh]);

  // Tonight's idea: any cuisine, from the server cache when the fridge has not changed.
  const { status, load } = r;
  useEffect(() => {
    if (status === 'idle') void load(null);
  }, [status, load]);

  const today = localToday();
  const items = useMemo(() => withPending(s.items, q.pending), [s.items, q.pending]);
  const summary = useMemo(() => fridgeScreenSummary(items, today), [items, today]);
  const tonight = useMemo(
    () => rankRecipes(r.recipes, s.items, today, appConfig.stock.expirySoonDays)[0],
    [r.recipes, s.items, today],
  );

  const date = new Date(now);
  const dimmed = isNight(date.getHours()) && now > awakeUntil;
  const offset = burnInOffset((now - startedAt) / 60_000);
  const sync = syncState({ connected: s.connected, lastSyncedAt: s.lastSyncedAt, now, pending: q.pending.length });
  const time = date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const day = date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  const lastSynced = s.lastSyncedAt
    ? new Date(s.lastSyncedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
    : 'never';

  const step = (i: Item) => toBase(stepFor(i.displayUnit), i.displayUnit);
  const use = summary.useFirst;

  const menu = () =>
    Alert.alert('This fridge screen', `Paired with ${h.household?.name ?? 'your household'}.`, [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Disconnect this phone',
        style: 'destructive',
        onPress: () =>
          Alert.alert(
            'Disconnect?',
            'This phone stops showing your fridge. Ask the household owner to remove it in Settings too.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Disconnect', style: 'destructive', onPress: () => void signOut() },
            ],
          ),
      },
    ]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={[styles.content, { transform: [{ translateX: offset.x }, { translateY: offset.y }] }]}
      >
        <View style={styles.top}>
          <View style={styles.flex}>
            <AppText style={styles.clock} accessibilityRole="header">
              {time}
            </AppText>
            <AppText color="muted" style={styles.day}>
              {day}
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${sync === 'offline' ? `Offline, last synced ${lastSynced}` : sync === 'syncing' ? 'Syncing' : 'Synced'}. Screen options`}
            onPress={menu}
            style={[styles.pill, { backgroundColor: sync === 'offline' ? colors.warnTint : colors.okTint }]}
          >
            <View
              aria-hidden
              style={[styles.pillDot, { backgroundColor: sync === 'offline' ? colors.tomato : colors.basil }]}
            />
            <AppText style={[styles.pillText, { color: sync === 'offline' ? colors.ink : colors.basil }]}>
              {sync === 'offline'
                ? `Offline · ${lastSynced}`
                : sync === 'syncing'
                  ? `Syncing ${q.pending.length}`
                  : `Synced · ${h.household?.name ?? ''}`}
            </AppText>
          </Pressable>
        </View>

        {q.failed ? (
          <Pressable onPress={q.clearFailed} style={styles.failed} accessibilityRole="button">
            <AppText color="tomato">{q.failed} Tap to dismiss.</AppText>
          </Pressable>
        ) : null}

        {use ? (
          <View style={styles.useFirst}>
            <AppText color="tomato" style={styles.kicker}>
              USE FIRST
            </AppText>
            <View style={styles.row}>
              <Tile name={use.name} category={use.category} icon={use.icon} size={88} />
              <View style={styles.flex}>
                <AppText variant="display" style={styles.useName} numberOfLines={2}>
                  {use.name}
                </AppText>
                <AppText color="muted" style={styles.big}>
                  {quantityText(use.balance, use.dimension, use.displayUnit)} ·{' '}
                  {use.daysLeft < 0
                    ? 'past its date'
                    : use.daysLeft === 0
                      ? 'today'
                      : `${use.daysLeft} ${use.daysLeft === 1 ? 'day' : 'days'} left`}
                </AppText>
              </View>
            </View>
            <View style={styles.row}>
              <View style={styles.flex}>
                <Button
                  label="Used it"
                  variant="secondary"
                  onPress={() => q.add({ itemId: use.id, delta: -use.balance, reason: 'used_up' })}
                />
              </View>
              <View style={styles.flex}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => q.add({ itemId: use.id, delta: -use.balance, reason: 'thrown_away' })}
                  style={styles.threw}
                >
                  <AppText color="tomato" style={styles.bold}>
                    Threw it out
                  </AppText>
                </Pressable>
              </View>
            </View>
          </View>
        ) : null}

        <View style={styles.card}>
          <View style={styles.row}>
            <AppText variant="title" style={styles.flex}>
              Running low
            </AppText>
            <Pressable accessibilityRole="button" onPress={() => router.push('/shopping')} style={styles.link}>
              <AppText color="basil" style={styles.bold}>
                Shopping list
              </AppText>
            </Pressable>
          </View>
          {summary.runningLow.length === 0 ? (
            <AppText color="muted">Nothing is running low.</AppText>
          ) : (
            summary.runningLow.map((i, n) => (
              <View key={i.id} style={[styles.row, styles.lowRow, n > 0 && styles.divider]}>
                <Tile name={i.name} category={i.category} icon={i.icon} size={56} />
                <View style={styles.flex}>
                  <AppText variant="title">{i.name}</AppText>
                  <AppText color="tomato">
                    {i.balance > 0 ? `${quantityText(i.balance, i.dimension, i.displayUnit)} left` : 'None left'}
                  </AppText>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Less ${i.name}`}
                  disabled={i.balance <= 0}
                  onPress={() => q.add({ itemId: i.id, delta: -Math.min(step(i), i.balance), reason: 'used_up' })}
                  style={[styles.round, styles.minus, i.balance <= 0 && styles.off]}
                >
                  <AppText style={styles.sign}>−</AppText>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`More ${i.name}`}
                  onPress={() => q.add({ itemId: i.id, delta: step(i), reason: 'bought' })}
                  style={[styles.round, styles.plus]}
                >
                  <AppText style={[styles.sign, { color: colors.cream }]}>+</AppText>
                </Pressable>
              </View>
            ))
          )}
        </View>

        {tonight ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: tonight.recipe.id } })}
            style={styles.tonight}
          >
            <View style={styles.flex}>
              <AppText style={[styles.kicker, { color: colors.cream }]}>TONIGHT</AppText>
              <AppText variant="heading" style={styles.tonightTitle} numberOfLines={2}>
                {tonight.recipe.title}
              </AppText>
              <AppText style={{ color: colors.cream }}>
                {tonight.recipe.minutes} min · {bestMatchReason(tonight)}
              </AppText>
            </View>
            <AppText style={styles.chevron}>›</AppText>
          </Pressable>
        ) : null}

        <View style={styles.row}>
          <View style={styles.scanBtn}>
            <Button label="Scan an item" onPress={() => router.push('/fridge-scan')} />
          </View>
          <Pressable accessibilityRole="button" onPress={() => router.push('/fridge-list')} style={styles.full}>
            <AppText style={styles.bold}>Full list</AppText>
          </Pressable>
        </View>
      </ScrollView>

      {dimmed ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Screen dimmed for the night. Tap to wake"
          onPress={() => setAwakeUntil(Date.now() + WAKE_MS)}
          style={styles.dim}
        >
          <AppText style={styles.dimClock}>{time}</AppText>
        </Pressable>
      ) : null}
    </SafeAreaView>
  );
}

const R = 64;
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  content: { padding: space.xl, gap: space.lg },
  flex: { flex: 1 },
  bold: { fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  clock: { fontSize: 72, lineHeight: 80, fontWeight: '700' },
  day: { fontSize: 20 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderRadius: radii.pill,
    paddingHorizontal: space.lg,
    minHeight: 44,
    maxWidth: '55%',
  },
  pillDot: { width: 10, height: 10, borderRadius: 5 },
  pillText: { fontWeight: '700', flexShrink: 1 },
  failed: { backgroundColor: colors.alertTint, borderRadius: radii.lg, padding: space.lg },
  useFirst: { backgroundColor: colors.alertTint, borderRadius: radii.lg + 8, padding: space.xl, gap: space.lg },
  kicker: { fontWeight: '700', letterSpacing: 1 },
  useName: { fontSize: 40, lineHeight: 46 },
  big: { fontSize: 18 },
  threw: {
    minHeight: 56,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.tomato,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.lg + 8,
    padding: space.xl,
    gap: space.sm,
  },
  link: { minHeight: 44, justifyContent: 'center' },
  lowRow: { paddingVertical: space.md },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  round: { width: R, height: R, borderRadius: R / 2, alignItems: 'center', justifyContent: 'center' },
  minus: { backgroundColor: colors.cream, borderWidth: 1, borderColor: colors.border },
  plus: { backgroundColor: colors.basil },
  off: { opacity: 0.4 },
  sign: { fontSize: 30, color: colors.ink },
  tonight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.basil,
    borderRadius: radii.lg + 8,
    padding: space.xl,
  },
  tonightTitle: { color: colors.cream, fontSize: 28, lineHeight: 34 },
  chevron: { color: colors.cream, fontSize: 36 },
  scanBtn: { flex: 2 },
  full: {
    flex: 1,
    minHeight: 56,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.ink,
    opacity: 0.92,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimClock: { color: colors.muted, fontSize: 56, fontWeight: '700' },
});
