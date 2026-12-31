// The fridge at the top of Home (owner requests 2026-12-10). It starts shut, greeting the person by name; tapping the
// door or its "Open fridge" button swings it open, the light comes on and the household's food fills its shelves,
// each with the days it has left.
// Where food goes and what its badge says come from @fresh/domain (fridgeLayout, fridgeBadge, eggCount). A full
// fridge (owner request 2026-12-10) shows each category closed with a count; tap one to see its food. Categories with
// food going off today or tomorrow start open (fridgeShowsCategories, fridgeCategoriesOpenAtStart). Hold a food
// to bin it or mark it used up (BinSheet).
// Runs on the UI thread with Reanimated. Reduce Motion: the greeting still shows, then the door
// fades away and the food fades in, nothing moves (owner report 2026-12-10).
import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import Animated, {
  type SharedValue,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Path } from 'react-native-svg';
import { router, useIsFocused } from 'expo-router';
import {
  eggCount,
  fridgeBadge,
  fridgeCategoriesOpenAtStart,
  fridgeLayout,
  fridgeShowsCategories,
  fridgeTileSize,
  itemIcon,
  type BadgeTone,
  type FridgeSection,
} from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, fonts, foodTints, minTouchTarget, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Icon } from '@/components/icons';
import { PressScale } from '@/components/press-scale';
import { IconTile } from '@/features/stock/presentation';
import type { Item } from '@/features/stock/stock';
import { onFridgeDoorReplay, setFridgeDoorOpen, takeFridgeStartsOpen } from '@/features/home/door-state';
import { BinSheet } from '@/features/home/bin-sheet';
import { FridgeDoor } from '@/features/home/fridge-door';
import type { DoorLook } from '@/features/home/fridge-look';
import { EASE_OUT, tapHaptic } from '@/lib/motion';

const DOOR_MS = 1300;
/** A short hold on a food opens the bin sheet. */
const HOLD_MS = 350;
/** Reduce Motion: the door fades instead of swinging. */
const FADE_MS = 400;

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
  const still = useReducedMotion();
  return useAnimatedStyle(() => {
    const t = interpolate(door.get(), [start, start + 0.28], [0, 1], 'clamp');
    if (still) return { opacity: t, transform: [] };
    return { opacity: t, transform: [{ translateY: (1 - t) * 10 }, { scale: 0.92 + 0.08 * t }] };
  });
}

export function OpenFridge({
  items,
  today,
  name,
  look = null,
  householdId = null,
  canEdit = false,
  onDragging,
}: {
  items: Item[];
  today: string;
  name: string;
  look?: DoorLook | null;
  householdId?: string | null;
  /** People can move the door's magnets and write its note; fridge screens cannot (decision 0024). */
  canEdit?: boolean;
  onDragging?: (dragging: boolean) => void;
}) {
  const reduced = useReducedMotion();
  const soon = appConfig.stock.expirySoonDays;
  const layout = useMemo(() => fridgeLayout(items, today), [items, today]);
  const bySection = useMemo(() => new Map(layout.map((s) => [s.section, s.items])), [layout]);
  const eggs = useMemo(() => eggCount(items), [items]);
  const total = layout.reduce((n, s) => n + s.items.length, 0);
  const cats = appConfig.fridgeCategories;
  const folded = fridgeShowsCategories(total, cats.above);
  const startOpen = useMemo(
    () => fridgeCategoriesOpenAtStart(layout, today, cats.openWithinDays),
    [layout, today, cats.openWithinDays],
  );
  // What the person tapped wins over how a category starts.
  // The food being binned or used up, from a hold.
  const [holding, setHolding] = useState<Item | null>(null);
  const hold = (item: Item) => {
    tapHaptic();
    setHolding(item);
  };
  const [tapped, setTapped] = useState<Map<FridgeSection, boolean>>(() => new Map());
  const isOpen = (s: FridgeSection) => !folded || (tapped.get(s) ?? startOpen.has(s));
  const toggle = (s: FridgeSection) => setTapped((m) => new Map(m).set(s, !isOpen(s)));
  const shown = folded ? layout.reduce((n, s) => n + (isOpen(s.section) ? s.items.length : 0), 0) : total;
  const size = fridgeTileSize(shown);
  // A category's title: a plain label, or when folded a button with its count that opens and closes it.
  const title = (section: FridgeSection, dark = false) => {
    const label = sectionLabel[section];
    if (!folded) {
      return (
        <AppText variant="mono" color={dark ? 'onInkMuted' : 'muted'} numberOfLines={1}>
          {label}
        </AppText>
      );
    }
    const count = section === 'eggs' && eggs !== null ? eggs : (bySection.get(section)?.length ?? 0);
    const on = isOpen(section);
    return (
      <PressScale
        accessibilityRole="button"
        accessibilityState={{ expanded: on }}
        accessibilityLabel={`${label}, ${count}${section === 'eggs' && eggs !== null ? ' eggs' : count === 1 ? ' item' : ' items'}`}
        onPress={() => toggle(section)}
        style={styles.catRow}
      >
        <AppText variant="mono" color={dark ? 'onInkMuted' : 'muted'} numberOfLines={1} style={styles.catLabel}>
          {`${label} · ${count}`}
        </AppText>
        <Icon name={on ? 'minus' : 'plus'} color={dark ? colors.onInkMuted : colors.muted} size={16} />
      </PressScale>
    );
  };

  // 0 = closed, 1 = open.
  // Open already when the welcome video just played.
  const [startedOpen] = useState(takeFridgeStartsOpen);
  const door = useSharedValue(startedOpen ? 1 : 0);
  // Once open, the door is removed so it never catches a tap meant for the food.
  const [open, setOpen] = useState(startedOpen);
  // + in the tab bar shows on Home only once the door is open. Shut again when Home goes away.
  useEffect(() => {
    setFridgeDoorOpen(open);
    return () => setFridgeDoorOpen(false);
  }, [open]);
  // The person opens the door: a tap on it or on its "Open fridge" button.
  const openDoor = () =>
    door.set(
      withTiming(1, { duration: reduced ? FADE_MS : DOOR_MS, easing: EASE_OUT }, (done) => {
        if (done) scheduleOnRN(setOpen, true);
      }),
    );
  // Shut again, waiting for a tap: when the app comes back from the background (Home stays loaded there) and from
  // "Fridge" in the + menu. Not on tab switches.
  const closeDoor = () => {
    door.set(0);
    setOpen(false);
  };
  const focused = useIsFocused();
  const live = useRef(false);
  useEffect(() => {
    live.current = focused;
  }, [focused]);
  useEffect(() => {
    let last = AppState.currentState;
    const sub = AppState.addEventListener('change', (next) => {
      const back = last === 'background' && next === 'active';
      last = next;
      if (back && live.current) closeDoor();
    });
    const stop = onFridgeDoorReplay(closeDoor);
    return () => {
      sub.remove();
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one pair of listeners for the life of Home
  }, []);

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
        onHold={hold}
      />
    ));

  const empty = layout.length === 0;

  return (
    <View style={[styles.body, look?.bodyColour ? { backgroundColor: look.bodyColour } : null]} accessibilityLabel="Your fridge">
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
            if (folded && !isOpen('eggs')) return <Shelf key={section} title={title('eggs')} />;
            return eggs === null ? (
              <Shelf key={section} title={title('eggs')}>
                {chips('eggs')}
              </Shelf>
            ) : (
              <EggTray
                key={section}
                title={title('eggs')}
                count={eggs}
                items={list}
                today={today}
                soon={soon}
                door={door}
                index={next()}
                onHold={hold}
              />
            );
          }
          if (!bySection.has(section)) return null;
          return (
            <Shelf key={section} title={title(section)}>
              {isOpen(section) ? chips(section) : null}
            </Shelf>
          );
        })}
        {bySection.has('produce') ? (
          <View style={styles.crisper}>
            {title('produce')}
            {isOpen('produce') ? <View style={styles.row}>{chips('produce')}</View> : null}
          </View>
        ) : null}
        <Animated.View pointerEvents="none" style={[styles.dark, darkStyle]} />
      </View>

      {DOOR.some((s) => bySection.has(s)) ? (
        <View style={styles.door}>
          {DOOR.filter((s) => bySection.has(s)).map((section) => (
            <View key={section} style={styles.bin}>
              {title(section, true)}
              {isOpen(section) ? <View style={styles.row}>{chips(section, true)}</View> : null}
            </View>
          ))}
        </View>
      ) : null}

      {bySection.has('freezer') ? (
        <View style={styles.freezer}>
          {title('freezer')}
          {isOpen('freezer') ? <View style={styles.row}>{chips('freezer')}</View> : null}
        </View>
      ) : null}

      {/* The door, in the household's own fridge look when there is one. It opens when tapped. */}
      {holding ? <BinSheet item={holding} onClose={() => setHolding(null)} /> : null}
      {open ? null : (
        <FridgeDoor
          door={door}
          look={look}
          name={name}
          onOpen={openDoor}
          householdId={householdId}
          canEdit={canEdit}
          onDragging={onDragging}
          items={items}
          today={today}
        />
      )}
    </View>
  );
}

function Shelf({ title, children }: { title: React.ReactNode; children?: React.ReactNode }) {
  const has = Array.isArray(children) ? children.length > 0 : !!children;
  return (
    <View style={styles.shelf}>
      {title}
      {has ? <View style={styles.row}>{children}</View> : null}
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
  onHold,
}: {
  item: Item;
  today: string;
  soon: number;
  dark: boolean;
  size: { tile: number; names: boolean };
  door: SharedValue<number>;
  index: number;
  onHold: (item: Item) => void;
}) {
  const style = useFoodIn(door, index);
  const badge = fridgeBadge(item.expiryDate, today, soon);
  return (
    <Animated.View style={style}>
      <PressScale
        accessibilityRole="button"
        accessibilityLabel={badge ? `${item.name}, ${spoken(badge.text)}` : item.name}
        accessibilityHint="Opens Update stock. Hold to bin it or mark it used up"
        accessibilityActions={[{ name: 'longpress', label: 'Bin or used up' }]}
        onAccessibilityAction={() => onHold(item)}
        onPress={() => router.push({ pathname: '/stock/[itemId]', params: { itemId: item.id } })}
        onLongPress={() => onHold(item)}
        delayLongPress={HOLD_MS}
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
const EGG = { width: 18, height: 22 };

/** One egg, narrow end up. An empty slot in the tray stays a round hollow. */
function Egg() {
  return (
    <Svg width={EGG.width} height={EGG.height} viewBox="0 0 18 22">
      <Path
        d="M9 1C12.8 1 17 7.6 17 13C17 17.8 13.5 21 9 21C4.5 21 1 17.8 1 13C1 7.6 5.2 1 9 1Z"
        fill={foodTints.cream}
        stroke={colors.ink}
        strokeWidth={1.5}
      />
    </Svg>
  );
}

function EggTray({
  title,
  count,
  items,
  today,
  soon,
  door,
  index,
  onHold,
}: {
  title: React.ReactNode;
  count: number;
  items: Item[];
  today: string;
  soon: number;
  door: SharedValue<number>;
  index: number;
  onHold: (item: Item) => void;
}) {
  const style = useFoodIn(door, index);
  const first = items[0];
  if (!first) return null;
  const badge = fridgeBadge(first.expiryDate, today, soon);
  const filled = Math.min(count, SLOTS);
  return (
    <View style={styles.shelf}>
      {title}
      <Animated.View style={style}>
        <PressScale
          accessibilityRole="button"
          accessibilityLabel={`Eggs, ${count} left${badge ? `, ${spoken(badge.text)}` : ''}`}
          accessibilityHint="Opens Update stock. Hold to bin eggs or mark them used up"
          accessibilityActions={[{ name: 'longpress', label: 'Bin or used up' }]}
          onAccessibilityAction={() => onHold(first)}
          onPress={() => router.push({ pathname: '/stock/[itemId]', params: { itemId: first.id } })}
          onLongPress={() => onHold(first)}
          delayLongPress={HOLD_MS}
          style={styles.tray}
        >
          <View style={styles.slots}>
            {Array.from({ length: SLOTS }, (_, i) => (
              <View key={i} style={styles.slot}>
                {i < filled ? <Egg /> : <View style={styles.hollow} />}
              </View>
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
  catRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: minTouchTarget },
  catLabel: { flex: 1 },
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
  slots: { width: 6 * EGG.width + 5 * 5, flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  slot: { ...EGG, alignItems: 'center', justifyContent: 'center' },
  hollow: { width: 16, height: 16, borderRadius: 8, backgroundColor: colors.bar },
  trayText: { alignItems: 'flex-start' },
  eggCount: { fontFamily: fonts.heading, fontSize: 28, lineHeight: 32 },
  trayBadge: { position: 'absolute', top: -8, right: -6 },
});
