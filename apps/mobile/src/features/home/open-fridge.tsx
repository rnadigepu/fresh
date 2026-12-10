// The open fridge at the top of Home (owner request 2026-12-10). Every time Home opens the door swings open on its
// left hinge, the light comes on and the household's food fills its shelves, each with the days it has left.
// Where food goes and what its badge says come from @fresh/domain (fridgeLayout, fridgeBadge, eggCount).
// Runs on the UI thread with Reanimated. Tap the door to skip. Reduce Motion: the fridge is open from the start and
// the food fades in without moving.
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  type SharedValue,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { router } from 'expo-router';
import {
  eggCount,
  fridgeBadge,
  fridgeLayout,
  fridgeTileSize,
  itemIcon,
  type BadgeTone,
  type FridgeSection,
} from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, fonts, foodTints, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { PressScale } from '@/components/press-scale';
import { IconTile } from '@/features/stock/presentation';
import type { Item } from '@/features/stock/stock';
import { setFridgeDoorOpen } from '@/features/home/door-state';
import { EASE_OUT } from '@/lib/motion';

/** Long enough to read the greeting on the closed door. */
const DOOR_DELAY_MS = 700;
const DOOR_MS = 950;
const DOOR_OPEN_DEG = -100;

const sectionLabel: Record<FridgeSection, string> = {
  dairy: 'Dairy',
  eggs: 'Egg tray',
  meat: 'Meat & fish',
  other: 'Other',
  produce: 'Produce',
  drinks: 'Drinks',
  sauces: 'Sauces & jars',
  freezer: 'Freezer',
};
const SHELVES: FridgeSection[] = ['dairy', 'eggs', 'meat', 'other'];
const DOOR: FridgeSection[] = ['drinks', 'sauces'];

const badgeLook: Record<BadgeTone, { bg: string; fg: string }> = {
  expired: { bg: colors.danger, fg: colors.onInk },
  soon: { bg: colors.amberTint, fg: colors.amber },
  ok: { bg: colors.surface, fg: colors.muted },
};

/** Small days-left pill that sits on the top edge of a food, not over the picture. */
function Badge({ text, tone }: { text: string; tone: BadgeTone }) {
  const look = badgeLook[tone];
  return (
    <View style={[styles.pill, { backgroundColor: look.bg, borderColor: tone === 'ok' ? colors.border : look.bg }]}>
      <AppText style={[styles.pillText, { color: look.fg }]} maxFontSizeMultiplier={1.2}>
        {text === 'Expired' ? 'EXP' : text.toUpperCase()}
      </AppText>
    </View>
  );
}

function spoken(text: string): string {
  if (text === 'Expired' || text === 'Today') return text === 'Today' ? 'use today' : 'expired';
  const n = Number.parseInt(text, 10);
  return text.endsWith('w') ? `about ${n} ${n === 1 ? 'week' : 'weeks'} left` : `${n} ${n === 1 ? 'day' : 'days'} left`;
}

/**
 * The i-th food fades and rises into place while the door opens, one after another, driven by the door's own
 * progress (0 closed, 1 open). Tapping the door to skip therefore finishes the food too.
 */
function useFoodIn(door: SharedValue<number>, i: number) {
  const start = 0.32 + Math.min(i, 12) * 0.03;
  return useAnimatedStyle(() => {
    const t = interpolate(door.get(), [start, start + 0.28], [0, 1], 'clamp');
    return { opacity: t, transform: [{ translateY: (1 - t) * 10 }, { scale: 0.92 + 0.08 * t }] };
  });
}

export function OpenFridge({ items, today, name }: { items: Item[]; today: string; name: string }) {
  const reduced = useReducedMotion();
  const soon = appConfig.stock.expirySoonDays;
  const layout = useMemo(() => fridgeLayout(items, today), [items, today]);
  const bySection = useMemo(() => new Map(layout.map((s) => [s.section, s.items])), [layout]);
  const eggs = useMemo(() => eggCount(items), [items]);
  const size = fridgeTileSize(layout.reduce((n, s) => n + s.items.length, 0));

  // 0 = closed, 1 = open. Plays once each time Home opens (each app start).
  const door = useSharedValue(reduced ? 1 : 0);
  // Once open, the door is removed so it never catches a tap meant for the food.
  const [open, setOpen] = useState(reduced);
  // The Home buttons appear only once the door is open.
  useEffect(() => setFridgeDoorOpen(open), [open]);
  const finish = (ms: number, delay = 0) =>
    door.set(
      withDelay(
        delay,
        withTiming(1, { duration: ms, easing: EASE_OUT }, (done) => {
          if (done) scheduleOnRN(setOpen, true);
        }),
      ),
    );
  useEffect(() => {
    if (!reduced) finish(DOOR_MS, DOOR_DELAY_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- plays once when Home opens
  }, []);

  const doorStyle = useAnimatedStyle(() => {
    const p = door.get();
    return {
      opacity: interpolate(p, [0.7, 1], [1, 0], 'clamp'),
      transform: [{ perspective: 1100 }, { rotateY: `${DOOR_OPEN_DEG * p}deg` }],
    };
  });
  // The inside is dark until the door is a little open, then the light comes on.
  const darkStyle = useAnimatedStyle(() => ({ opacity: interpolate(door.get(), [0.05, 0.35], [1, 0], 'clamp') }));
  const lightStyle = useAnimatedStyle(() => ({ opacity: interpolate(door.get(), [0.1, 0.45], [0, 1], 'clamp') }));

  // One running number so food appears top to bottom across sections.
  let n = 0;
  const next = () => n++;

  const chips = (section: FridgeSection, dark = false) =>
    (bySection.get(section) ?? []).map((item) => (
      <FoodChip
        key={item.id}
        item={item}
        today={today}
        soon={soon}
        dark={dark}
        size={size}
        door={door}
        index={next()}
      />
    ));

  const empty = layout.length === 0;

  return (
    <View style={styles.body} accessibilityLabel="Your fridge">
      <View style={styles.inside}>
        <Animated.View pointerEvents="none" style={[styles.lamp, lightStyle]} />
        {empty ? (
          <View style={styles.empty}>
            <AppText variant="section">Your fridge is empty</AppText>
            <AppText variant="small" color="muted">
              Scan your fridge or a receipt and your food shows up here, with the days it has left.
            </AppText>
          </View>
        ) : null}
        {SHELVES.map((section) => {
          if (section === 'eggs') {
            const list = bySection.get('eggs');
            if (!list) return null;
            return eggs === null ? (
              <Shelf key={section} label={sectionLabel.eggs}>
                {chips('eggs')}
              </Shelf>
            ) : (
              <EggTray key={section} count={eggs} items={list} today={today} soon={soon} door={door} index={next()} />
            );
          }
          if (!bySection.has(section)) return null;
          return (
            <Shelf key={section} label={sectionLabel[section]}>
              {chips(section)}
            </Shelf>
          );
        })}
        {bySection.has('produce') ? (
          <View style={styles.crisper}>
            <AppText variant="mono" color="muted">
              {sectionLabel.produce}
            </AppText>
            <View style={styles.row}>{chips('produce')}</View>
          </View>
        ) : null}
        <Animated.View pointerEvents="none" style={[styles.dark, darkStyle]} />
      </View>

      {DOOR.some((s) => bySection.has(s)) ? (
        <View style={styles.door}>
          {DOOR.filter((s) => bySection.has(s)).map((section) => (
            <View key={section} style={styles.bin}>
              <AppText variant="mono" color="onInkMuted" numberOfLines={1}>
                {sectionLabel[section]}
              </AppText>
              <View style={styles.row}>{chips(section, true)}</View>
            </View>
          ))}
        </View>
      ) : null}

      {bySection.has('freezer') ? (
        <View style={styles.freezer}>
          <AppText variant="mono" color="muted">
            {sectionLabel.freezer}
          </AppText>
          <View style={styles.row}>{chips('freezer')}</View>
        </View>
      ) : null}

      {/* The door: ink, hinged on the left. Tap it to skip straight to the open fridge. */}
      {open ? null : (
      <Animated.View style={[styles.doorFront, doorStyle]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={name ? `Welcome back, ${name}. Open the fridge` : 'Open the fridge'}
          onPress={() => finish(160)}
        >
          <View style={styles.brand}>
            <View style={styles.brandDot} />
            <AppText style={styles.brandText} color="onInk">
              {appConfig.appName.toUpperCase()}
            </AppText>
          </View>
          <View style={styles.greeting}>
            <AppText style={styles.hello} color="onInkMuted">
              {name ? 'Welcome back,' : 'Welcome back'}
            </AppText>
            {name ? (
              <AppText style={styles.name} color="onInk" numberOfLines={2}>
                {name}
              </AppText>
            ) : null}
          </View>
          <View style={styles.handle} />
        </Pressable>
      </Animated.View>
      )}
    </View>
  );
}

function Shelf({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.shelf}>
      <AppText variant="mono" color="muted">
        {label}
      </AppText>
      <View style={styles.row}>{children}</View>
    </View>
  );
}

function FoodChip({
  item,
  today,
  soon,
  dark,
  size,
  door,
  index,
}: {
  item: Item;
  today: string;
  soon: number;
  dark: boolean;
  size: { tile: number; names: boolean };
  door: SharedValue<number>;
  index: number;
}) {
  const style = useFoodIn(door, index);
  const badge = fridgeBadge(item.expiryDate, today, soon);
  return (
    <Animated.View style={style}>
      <PressScale
        accessibilityRole="button"
        accessibilityLabel={badge ? `${item.name}, ${spoken(badge.text)}` : item.name}
        accessibilityHint="Opens Update stock"
        onPress={() => router.push({ pathname: '/stock/[itemId]', params: { itemId: item.id } })}
        style={[styles.chip, { width: size.names ? size.tile + 14 : size.tile }]}
      >
        <IconTile icon={itemIcon(item)} size={size.tile} />
        {size.names ? (
          <AppText
            variant="caption"
            color={dark ? 'onInkMuted' : 'muted'}
            numberOfLines={1}
            style={[styles.chipName, { width: size.tile + 14 }]}
          >
            {item.name}
          </AppText>
        ) : null}
        {badge ? (
          <View style={styles.badge}>
            <Badge text={badge.text} tone={badge.tone} />
          </View>
        ) : null}
      </PressScale>
    </Animated.View>
  );
}

const SLOTS = 12;

function EggTray({
  count,
  items,
  today,
  soon,
  door,
  index,
}: {
  count: number;
  items: Item[];
  today: string;
  soon: number;
  door: SharedValue<number>;
  index: number;
}) {
  const style = useFoodIn(door, index);
  const first = items[0];
  if (!first) return null;
  const badge = fridgeBadge(first.expiryDate, today, soon);
  const filled = Math.min(count, SLOTS);
  return (
    <View style={styles.shelf}>
      <AppText variant="mono" color="muted">
        {sectionLabel.eggs}
      </AppText>
      <Animated.View style={style}>
        <PressScale
          accessibilityRole="button"
          accessibilityLabel={`Eggs, ${count} left${badge ? `, ${spoken(badge.text)}` : ''}`}
          accessibilityHint="Opens Update stock"
          onPress={() => router.push({ pathname: '/stock/[itemId]', params: { itemId: first.id } })}
          style={styles.tray}
        >
          <View style={styles.slots}>
            {Array.from({ length: SLOTS }, (_, i) => (
              <View key={i} style={[styles.slot, i < filled && styles.egg]} />
            ))}
          </View>
          <View style={styles.trayText}>
            <AppText style={styles.eggCount}>{String(count)}</AppText>
            <AppText variant="mono" color="muted">
              {count === 1 ? 'egg left' : 'eggs left'}
            </AppText>
          </View>
          {badge ? (
            <View style={styles.trayBadge}>
              <Badge text={badge.text} tone={badge.tone} />
            </View>
          ) : null}
        </PressScale>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { backgroundColor: colors.ink, borderRadius: 28, padding: space.sm, gap: space.sm },
  inside: { backgroundColor: colors.surface, borderRadius: radii.xl, overflow: 'hidden', paddingBottom: space.sm },
  lamp: { alignSelf: 'center', width: 64, height: 5, borderRadius: 3, backgroundColor: colors.lime, marginTop: space.sm },
  dark: { ...StyleSheet.absoluteFill, backgroundColor: colors.panel },
  empty: { padding: space.xl, gap: space.sm },
  shelf: {
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
    paddingBottom: space.sm,
    gap: space.xs,
    borderBottomWidth: 4,
    borderBottomColor: colors.border,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.sm, rowGap: space.md, paddingTop: space.md },
  crisper: {
    marginHorizontal: space.sm,
    marginTop: space.sm,
    padding: space.md,
    borderRadius: radii.lg,
    backgroundColor: colors.tile,
    gap: space.xs,
  },
  door: { flexDirection: 'row', backgroundColor: colors.panel, borderRadius: radii.xl, padding: space.md, gap: space.md },
  bin: {
    flex: 1,
    gap: space.xs,
    paddingBottom: space.md,
    borderBottomWidth: 6,
    borderBottomColor: colors.panelRaised,
  },
  freezer: { backgroundColor: foodTints.blue, borderRadius: radii.xl, padding: space.md, gap: space.xs },
  chip: { alignItems: 'center', gap: 2 },
  chipName: { textAlign: 'center' },
  badge: { position: 'absolute', top: -9, alignSelf: 'center' },
  pill: { height: 16, minWidth: 22, paddingHorizontal: 5, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  pillText: { fontFamily: fonts.mono, fontSize: 10, lineHeight: 12, letterSpacing: 0.2 },
  tray: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    padding: space.md,
    borderRadius: radii.lg,
    backgroundColor: colors.tile,
    alignSelf: 'flex-start',
  },
  slots: { width: 6 * 18 + 5 * 5, flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  slot: { width: 18, height: 18, borderRadius: 9, backgroundColor: colors.bar },
  egg: { backgroundColor: foodTints.cream, borderWidth: 1.5, borderColor: colors.ink },
  trayText: { alignItems: 'flex-start' },
  eggCount: { fontFamily: fonts.heading, fontSize: 28, lineHeight: 32 },
  trayBadge: { position: 'absolute', top: -8, right: -6 },
  doorFront: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.ink,
    borderRadius: 28,
    transformOrigin: 'left center',
    backfaceVisibility: 'hidden',
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.sm, position: 'absolute', top: space.xl, left: space.xl },
  brandDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.lime },
  brandText: { fontFamily: fonts.heading, fontSize: 18, letterSpacing: 3 },
  greeting: { position: 'absolute', left: space.xl, right: 64, top: '38%', gap: space.xs },
  hello: { fontFamily: fonts.body, fontSize: 18, lineHeight: 24 },
  name: { fontFamily: fonts.heading, fontSize: 40, lineHeight: 44, letterSpacing: -0.8 },
  handle: {
    position: 'absolute',
    right: space.lg,
    top: 80,
    width: 8,
    height: 140,
    borderRadius: 4,
    backgroundColor: colors.panelRaised,
  },
});
