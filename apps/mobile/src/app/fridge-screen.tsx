// Fridge Mode (Bento design, Milestone 7). Opens on a person's phone from Home, and is the only home screen of a
// paired old phone. Always on (keep awake), dims at night until touched, shifts a few pixels against burn-in, shows
// whether it is synced, and keeps edits made while offline. No health details are shown here.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import {
  burnInOffset,
  daysUntil,
  fridgeScreenSummary,
  isNight,
  monthSavings,
  rankRecipes,
  stepFor,
  syncState,
  toBase,
  withPending,
} from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, fonts, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { bento, RoundButton, Tag } from '@/components/bento';
import { Button } from '@/components/button';
import { Icon, type IconName } from '@/components/icons';
import { signOut } from '@/lib/auth';
import { localToday } from '@/lib/dates';
import { useHousehold } from '@/features/household/household';
import { useRecipes } from '@/features/recipes/recipes';
import { useSavingsData } from '@/features/savings/savings';
import { heartbeat } from '@/features/screen/pairing';
import { usePendingChanges } from '@/features/screen/pending';
import { formatMoney, itemMeta, Tile } from '@/features/stock/presentation';
import { useStock, type Item } from '@/features/stock/stock';

const TICK_MS = 15_000;
const HEARTBEAT_MS = 5 * 60_000;
const WAKE_MS = 2 * 60_000;
type Panel = 'use' | 'log' | null;

export default function FridgeMode() {
  useKeepAwake();
  const h = useHousehold();
  const s = useStock();
  const r = useRecipes();
  const d = useSavingsData();
  const q = usePendingChanges();
  const [now, setNow] = useState(() => Date.now());
  const [startedAt] = useState(() => Date.now());
  const [awakeUntil, setAwakeUntil] = useState(0);
  const [panel, setPanel] = useState<Panel>(null);

  // Clock, night dimming and burn-in shift all follow this tick.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(t);
  }, []);

  // Tell the owner's phone a paired screen is alive, and refresh in case a live update was missed.
  const { refresh } = s;
  const { isScreen } = h;
  useEffect(() => {
    if (isScreen) void heartbeat();
    const t = setInterval(() => {
      if (isScreen) void heartbeat();
      void refresh();
    }, HEARTBEAT_MS);
    return () => clearInterval(t);
  }, [refresh, isScreen]);

  // Tonight's ideas: any cuisine, from the server cache when the fridge has not changed.
  const { status, load, safetyComplete } = r;
  useEffect(() => {
    if (status === 'idle' && safetyComplete) void load(null);
  }, [status, load, safetyComplete]);

  const today = localToday();
  const soonDays = appConfig.stock.expirySoonDays;
  const items = useMemo(() => withPending(s.items, q.pending), [s.items, q.pending]);
  const stocked = useMemo(() => {
    const days = (i: Item) => daysUntil(i.expiryDate, today) ?? Number.POSITIVE_INFINITY;
    return items.filter((i) => i.balance > 0).sort((a, b) => days(a) - days(b) || a.name.localeCompare(b.name));
  }, [items, today]);
  const soon = stocked.filter((i) => (daysUntil(i.expiryDate, today) ?? Infinity) <= soonDays);
  const low = useMemo(() => fridgeScreenSummary(items, today).runningLow.length, [items, today]);
  const ideas = useMemo(() => rankRecipes(r.recipes, s.items, today, soonDays), [r.recipes, s.items, today, soonDays]);
  const saved = useMemo(() => monthSavings(d.entries, d.items, today).saved.cents, [d.entries, d.items, today]);
  const toBuy = s.shopping.filter((x) => !x.doneAt).length;

  const date = new Date(now);
  const dimmed = isNight(date.getHours()) && now > awakeUntil;
  const offset = burnInOffset((now - startedAt) / 60_000);
  const sync = syncState({ connected: s.connected, lastSyncedAt: s.lastSyncedAt, now, pending: q.pending.length });
  const clock = (ms: number) => new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const step = (i: Item) => Math.min(toBase(stepFor(i.displayUnit), i.displayUnit), i.balance);

  const exit = () => {
    if (!isScreen) return router.canGoBack() ? router.back() : router.replace('/');
    Alert.alert('Disconnect this phone?', 'It stops showing your fridge. Ask the owner to remove it in Settings too.', [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Disconnect', style: 'destructive', onPress: () => void signOut() },
    ]);
  };
  const toggle = (p: Panel) => setPanel((x) => (x === p ? null : p));
  const openList = () => (isScreen ? router.push('/screen-shopping') : router.navigate('/shopping'));
  const openFridge = () => (isScreen ? router.push('/fridge-list') : router.navigate('/fridge'));

  const syncText =
    sync === 'offline'
      ? `Offline · last synced ${s.lastSyncedAt ? clock(s.lastSyncedAt) : 'never'}`
      : sync === 'syncing'
        ? `Syncing ${q.pending.length} ${q.pending.length === 1 ? 'change' : 'changes'}`
        : `Synced to ${h.household?.name ?? 'your household'}`;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={[styles.content, { transform: [{ translateX: offset.x }, { translateY: offset.y }] }]}
      >
        <View style={bento.between}>
          <View style={bento.row}>
            <Tag text="Fridge Mode" tone="lime" pill />
            <AppText variant="mono" color="onInkMuted">
              {clock(now)}
            </AppText>
          </View>
          <Pressable accessibilityRole="button" onPress={exit} style={styles.exit}>
            <Icon name="close" color={colors.onInk} size={14} />
            <AppText variant="small" color="onInk" style={styles.bold}>
              Exit
            </AppText>
          </Pressable>
        </View>

        {q.failed ? (
          <Pressable onPress={q.clearFailed} style={styles.failed} accessibilityRole="button">
            <AppText variant="small" color="ink">
              {q.failed} Tap to dismiss.
            </AppText>
          </Pressable>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityHint="Opens the full list"
          onPress={openFridge}
          style={styles.panel}
        >
          <View style={bento.between}>
            <View style={bento.flex}>
              <AppText variant="mono" color="onInkMuted">
                {h.household?.name ?? 'Your fridge'}
              </AppText>
              <AppText variant="heading" color="onInk">
                {`${stocked.length} ${stocked.length === 1 ? 'item' : 'items'} · ${soon.length} soon`}
              </AppText>
            </View>
            {saved > 0 ? <Tag text={`~${formatMoney(saved)} saved`} tone="saved" pill /> : null}
          </View>
        </Pressable>

        <Pressable accessibilityRole="button" onPress={() => router.push('/fridge-scan')} style={styles.scan}>
          <View style={bento.flex}>
            <AppText variant="mono">Front camera</AppText>
            <AppText variant="heading">Hold item to scan</AppText>
          </View>
          <View style={styles.scanIcon}>
            <Icon name="camera" color={colors.lime} size={26} />
          </View>
        </Pressable>

        <View style={styles.grid}>
          <ActionTile
            icon="clock"
            hot
            title="Use today"
            note={
              soon
                .slice(0, 2)
                .map((i) => i.name)
                .join(' · ') || 'Nothing soon'
            }
            selected={panel === 'use'}
            onPress={() => toggle('use')}
          />
          <ActionTile
            icon="recipes"
            title="Cook now"
            note={ideas.length ? `${ideas.length} checked ${ideas.length === 1 ? 'meal' : 'meals'}` : 'No ideas yet'}
            onPress={() =>
              ideas[0] ? router.push({ pathname: '/recipe/[id]', params: { id: ideas[0].recipe.id } }) : void load(null)
            }
          />
          <ActionTile
            icon="minus"
            title="Log used"
            note="1-tap deduct"
            selected={panel === 'log'}
            onPress={() => toggle('log')}
          />
          <ActionTile
            icon="cart"
            title="Add to list"
            note={`${toBuy} on list${low ? ` · ${low} low` : ''}`}
            onPress={openList}
          />
        </View>

        {panel === 'use' ? (
          <PanelList empty="Nothing needs using soon.">
            {soon.slice(0, 6).map((i) => (
              <View key={i.id} style={styles.useRow}>
                <ItemLine item={i} today={today} />
                <View style={bento.row}>
                  <View style={bento.flex}>
                    <Button
                      label="Used it"
                      variant="lime"
                      onPress={() => q.add({ itemId: i.id, delta: -i.balance, reason: 'used_up' })}
                    />
                  </View>
                  <View style={bento.flex}>
                    <Button
                      label="Threw it out"
                      variant="secondary"
                      onPress={() => q.add({ itemId: i.id, delta: -i.balance, reason: 'thrown_away' })}
                    />
                  </View>
                </View>
              </View>
            ))}
          </PanelList>
        ) : null}
        {panel === 'log' ? (
          <PanelList empty="Your fridge is empty.">
            {stocked.slice(0, 12).map((i) => (
              <View key={i.id} style={bento.row}>
                <View style={bento.flex}>
                  <ItemLine item={i} today={today} />
                </View>
                <RoundButton
                  icon="minus"
                  label={`Use some ${i.name}`}
                  tone="panel"
                  size={52}
                  onPress={() => q.add({ itemId: i.id, delta: -step(i), reason: 'used_up' })}
                />
                <RoundButton
                  icon="plus"
                  label={`Add ${i.name}`}
                  tone="lime"
                  size={52}
                  onPress={() =>
                    q.add({ itemId: i.id, delta: toBase(stepFor(i.displayUnit), i.displayUnit), reason: 'bought' })
                  }
                />
              </View>
            ))}
          </PanelList>
        ) : null}

        <View style={styles.sync} accessible accessibilityLabel={syncText}>
          <View style={[styles.dot, { backgroundColor: sync === 'offline' ? colors.amberTint : colors.lime }]} />
          <AppText variant="mono" color="onInkMuted">
            {syncText}
          </AppText>
        </View>
      </ScrollView>

      {dimmed ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Screen dimmed for the night. Tap to wake"
          onPress={() => setAwakeUntil(Date.now() + WAKE_MS)}
          style={styles.dim}
        >
          <AppText style={styles.dimClock}>{clock(now)}</AppText>
        </Pressable>
      ) : null}
    </SafeAreaView>
  );
}

function ActionTile({
  icon,
  title,
  note,
  onPress,
  hot = false,
  selected = false,
}: {
  icon: IconName;
  title: string;
  note: string;
  onPress: () => void;
  hot?: boolean;
  selected?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${note}`}
      accessibilityState={{ expanded: selected }}
      onPress={onPress}
      style={[styles.tile, selected && { borderColor: colors.lime }]}
    >
      <View style={[styles.tileIcon, { backgroundColor: hot ? colors.amber : colors.panelRaised }]}>
        <Icon name={icon} color={hot ? colors.amberTint : colors.lime} size={22} />
      </View>
      <View>
        <AppText variant="section" color="onInk">
          {title}
        </AppText>
        <AppText variant="mono" color="onInkMuted" numberOfLines={2}>
          {note}
        </AppText>
      </View>
    </Pressable>
  );
}

function ItemLine({ item, today }: { item: Item; today: string }) {
  const days = daysUntil(item.expiryDate, today);
  const when = days === null ? null : days < 0 ? 'Expired' : days === 0 ? 'Today' : `${days}d left`;
  return (
    <View style={bento.row}>
      <Tile name={item.name} category={item.category} icon={item.icon} size={44} />
      <View style={bento.flex}>
        <AppText variant="title" color="onInk">
          {item.name}
        </AppText>
        <AppText variant="mono" color="onInkMuted">
          {[itemMeta(item), when].filter(Boolean).join(' · ')}
        </AppText>
      </View>
    </View>
  );
}

function PanelList({ children, empty }: { children: ReactNode[]; empty: string }) {
  return (
    <View style={[styles.panel, styles.list]}>
      {children.length ? (
        children
      ) : (
        <AppText variant="small" color="onInkMuted">
          {empty}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.ink },
  content: { flexGrow: 1, padding: space.xl, gap: space.lg, justifyContent: 'center' },
  bold: { fontFamily: fonts.bodyBold },
  exit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 44,
    paddingHorizontal: space.lg,
    borderRadius: radii.pill,
    backgroundColor: colors.panelRaised,
  },
  failed: { backgroundColor: colors.dangerTint, borderRadius: radii.lg, padding: space.lg },
  panel: {
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.panelRaised,
    borderRadius: radii.xl,
    padding: space.lg,
  },
  list: { gap: space.lg },
  useRow: { gap: space.md },
  scan: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.lime,
    borderRadius: 24,
    padding: 24,
  },
  scanIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  tile: {
    flexBasis: '46%',
    flexGrow: 1,
    minHeight: 136,
    justifyContent: 'space-between',
    gap: space.md,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.panelRaised,
    borderRadius: radii.xl,
    padding: space.xl,
  },
  tileIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  sync: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimClock: { color: colors.muted, fontFamily: fonts.heading, fontSize: 56, lineHeight: 64 },
});
