// The closed fridge on Home, drawn in the style of the Firefly welcome video (owner request 2026-12-16, decision
// 0022): pale doors with a dark cartoon outline, soft outlined handles, and a warm light that spills out as the
// doors swing open. Every household gets this style; the colour and fridge type are theirs (chosen in sign-up or
// Settings, or copied from a fridge photo, decision 0020), and so are the magnets cut out of that photo.
// Each door swings on its own hinge: pairs open from the middle, freezers too, so the food behind is never covered.
// It stays shut until tapped; an "Open fridge" button shows how. With Reduce Motion on, the doors fade instead of
// swinging and there is no glow: fewer and gentler, not none (owner report 2026-12-10).
// People can hold a magnet or the sticky note and drag it somewhere else on the door, and tap the note to write on
// it (owner request 2026-12-16, decision 0024). Fridge screens show both but cannot change them. While a magnet is
// held it wiggles and an X shows at the top of the fridge: let go over the X to remove it, after a check (2026-12-18).
// Widgets sit on the door too (decision 0025), starting with an "Eat me first" magnet. They move the same way, and
// letting one go over the X hides it (no check: Settings or the + button brings it back).
// People can add their own magnets with the + next to "Open fridge" (owner request 2026-12-20, decision 0027): food
// stickers, words and photos. They move the same way and come off at the X, with no check.
// The welcome animation shows this same fridge (showcase): just the doors, the name on top and the magnets, nothing
// to press, no greeting, note, widgets or "Open fridge" (owner request 2026-12-21, decision 0028).
import { useEffect, useState } from 'react';
import { scheduleOnRN } from 'react-native-worklets';
import { Image, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  cancelAnimation,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { router } from 'expo-router';
import {
  doorPanels,
  droppedOn,
  dropOnDoor,
  eatFirst,
  greetingPanel,
  noteHome,
  panelAt,
  textOn,
  widgetHome,
  WIDGETS,
  type Box,
  type CustomMagnet,
  type DoorPanel,
  type DoorStyle,
  type WidgetKind,
} from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, fonts, fridgeArt, fridgeColours, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Icon } from '@/components/icons';
import { AddMagnetSheet } from '@/features/home/add-magnet-sheet';
import { CustomMagnetFace, customMagnetLabel, customMagnetPx } from '@/features/home/custom-magnets';
import { EatFirstFace, eatFirstLabel } from '@/features/home/door-widgets';
import {
  moveCustomMagnet,
  moveMagnet,
  moveNote,
  moveWidget,
  removeCustomMagnet,
  setWidgetHidden,
  type DoorLook,
  type DoorMagnet,
} from '@/features/home/fridge-look';
import type { Item } from '@/features/stock/stock';
import { useHoldToMove } from '@/features/home/hold-to-move';
import { NoteSheet } from '@/features/home/note-sheet';
import { RemoveMagnetSheet } from '@/features/home/remove-magnet-sheet';
import { tapHaptic } from '@/lib/motion';

const OPEN_DEG = 100;
/** Outer corners of the fridge, and the softer corners where two doors meet. */
const RADIUS = 28;
const INNER_RADIUS = 10;
/** The gap between doors, where the outline of each shows as the seam. */
const GAP = 3;
const OUTLINE = 3;
/** A little tilt per magnet so they look stuck on by hand; fixed per position, never random. */
const TILTS = [-4, 3, -2, 5, -3, 2, -5, 4];
const NOTE_TILT = -3;
/** The note is square-ish and about a third of the fridge's width, never huge on a tablet. */
const NOTE_MAX = 132;
const NOTE_SHAPE = 0.86;
/** Points kept free inside each door's edge when placing: the outline, the seam and a tilt's corner. */
const INSET = 10;
/** The bin that shows at the top of the fridge while a magnet is dragged, and the space around it that counts. */
const BIN = 60;
const BIN_REACH = 24;
/** Widgets are a little smaller than the note, and lean the other way. */
const WIDGET_MAX = 118;
const WIDGET_SHAPE = 0.95;
const WIDGET_TILT = 2;
/** Degrees a lifted magnet tips each way while it wiggles. */
const WIGGLE = 3;

type Size = { w: number; h: number };
type Lifted = { kind: 'magnet' | 'note' | 'widget' | 'custom'; key: string; box: Box };

export const DEFAULT_FRIDGE_COLOUR = fridgeColours[0].hex;

export function FridgeDoor({
  door,
  look,
  name,
  onOpen,
  householdId = null,
  canEdit = false,
  onDragging,
  items = [],
  today = '',
  showcase = false,
  fallbackStyle = 'single',
}: {
  door: SharedValue<number>;
  look: DoorLook | null;
  name: string;
  onOpen: () => void;
  householdId?: string | null;
  /** People can move magnets and write the note; fridge screens cannot. */
  canEdit?: boolean;
  /** True while something is being dragged, so the page can stop scrolling. */
  onDragging?: (dragging: boolean) => void;
  /** The household's food and today's date, for the "Eat me first" magnet. */
  items?: readonly Item[];
  today?: string;
  /** Only the fridge itself, to look at (the welcome animation): nothing to press, no greeting, note or widgets. */
  showcase?: boolean;
  /** The fridge type drawn until the household's own look is known. */
  fallbackStyle?: DoorStyle;
}) {
  const [size, setSize] = useState<Size>({ w: 0, h: 0 });
  const [lifted, setLifted] = useState<Lifted | null>(null);
  const [editing, setEditing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // The "Open fridge" button, in points; magnets and the note are never left on top of it.
  const [overBin, setOverBin] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [button, setButton] = useState<{ x: number; w: number; h: number } | null>(null);
  const dx = useSharedValue(0);
  const dy = useSharedValue(0);
  const editable = canEdit && !!householdId && !showcase;
  const panels = doorPanels(look?.doorStyle ?? fallbackStyle);
  const body = look?.bodyColour ?? DEFAULT_FRIDGE_COLOUR;
  const light = textOn(body) === 'light';
  const ink = light ? colors.onInk : colors.ink;
  const quiet = light ? colors.onInkMuted : colors.muted;
  const hello = greetingPanel(panels);

  // Each magnet sits on the door under its centre, where it was on the real fridge.
  const magnetsOn = (i: number) =>
    (look?.magnets ?? [])
      .map((m, n) => ({ m, n }))
      .filter(({ m }) => panelAt(panels, m.x + m.w / 2, m.y + m.h / 2) === i);

  // The sticky note: where someone left it, else where it starts. Empty notes show only to people, as an invitation.
  const notePx = Math.min(NOTE_MAX, size.w * 0.34);
  const noteSize = size.w > 0 ? { w: notePx / size.w, h: (notePx * NOTE_SHAPE) / size.h } : { w: 0.3, h: 0.18 };
  const saved = look?.note;
  const PAD = 6;
  // Placing uses each door minus its outline and a little room, so a tilted magnet or note never pokes past the edge.
  const inset = { x: size.w > 0 ? INSET / size.w : 0, y: size.h > 0 ? INSET / size.h : 0 };
  const room = panels.map((p) => ({ ...p, x: p.x + inset.x, y: p.y + inset.y, w: p.w - inset.x * 2, h: p.h - inset.y * 2 }));
  const keepClear: Box | undefined =
    button && size.w > 0
      ? {
          x: (button.x - PAD) / size.w,
          y: (size.h - space.xl - button.h - PAD) / size.h,
          w: (button.w + PAD * 2) / size.w,
          h: (button.h + PAD * 2) / size.h,
        }
      : undefined;
  const notePlace =
    saved && saved.x !== null && saved.y !== null
      ? { x: saved.x, y: saved.y }
      : noteHome(room, noteSize, keepClear);
  const noteBox: Box = { ...notePlace, ...noteSize };
  const noteText = saved?.text ?? null;
  const showNote = !showcase && (editable || !!noteText);
  const notePanel = panelAt(panels, noteBox.x + noteBox.w / 2, noteBox.y + noteBox.h / 2);

  // Magnets people made: each where it was put (it is placed when added), sized for this fridge.
  const customBoxes = (look?.custom ?? []).map((m, n) => {
    const px = customMagnetPx(m, size.w);
    const box: Box = { x: m.x, y: m.y, w: size.w > 0 ? px.w / size.w : 0, h: size.h > 0 ? px.h / size.h : 0 };
    return { m, n, box, px, panel: panelAt(panels, box.x + box.w / 2, box.y + box.h / 2) };
  });
  // Widgets: placed after the magnets, the note and made magnets, each clear of what is already there unless moved.
  const widgetPx = Math.min(WIDGET_MAX, size.w * 0.31);
  const widgetSize = size.w > 0 ? { w: widgetPx / size.w, h: (widgetPx * WIDGET_SHAPE) / size.h } : { w: 0.28, h: 0.14 };
  const widgetBoxes = (() => {
    const taken: Box[] = [...(look?.magnets ?? []), ...(showNote ? [noteBox] : []), ...customBoxes.map((c) => c.box)];
    const out: { kind: WidgetKind; box: Box; panel: number }[] = [];
    const eat = look?.widgets.eat ?? { x: null, y: null, hidden: false };
    if (!eat.hidden && !showcase) {
      const at = eat.x !== null && eat.y !== null ? { x: eat.x, y: eat.y } : widgetHome(room, widgetSize, taken, keepClear);
      const box = { ...at, ...widgetSize };
      taken.push(box);
      out.push({ kind: 'eat', box, panel: panelAt(panels, box.x + box.w / 2, box.y + box.h / 2) });
    }
    return out;
  })();
  /** Where a new made magnet of this size (points) goes: the first free spot, like a widget. */
  const placeNew = (px: { w: number; h: number }) =>
    widgetHome(
      room,
      { w: px.w / Math.max(1, size.w), h: px.h / Math.max(1, size.h) },
      [...(look?.magnets ?? []), ...(showNote ? [noteBox] : []), ...widgetBoxes.map((w) => w.box), ...customBoxes.map((c) => c.box)],
      keepClear,
    );
  const hiddenWidgets = WIDGETS.filter((k) => look?.widgets[k]?.hidden);
  const pick = eatFirst(items, today) as { item: Item; days: number } | null;
  const openWidget = (kind: WidgetKind) => {
    if (!editable) return onOpen;
    if (kind === 'eat') return () => (pick ? router.push({ pathname: '/stock/[itemId]', params: { itemId: pick.item.id } }) : onOpen());
    return onOpen;
  };

  // A short line at the top of the fridge: red for a problem, white for good news.
  const [good, setGood] = useState(false);
  const say = (text: string, ok = false) => {
    setProblem(text);
    setGood(ok);
    setTimeout(() => setProblem(null), 3000);
  };
  const lift = (next: Lifted) => {
    dx.set(0);
    dy.set(0);
    setLifted(next);
    onDragging?.(true);
    tapHaptic();
  };
  // The bin, as fractions of the front, a little bigger than it looks so it is easy to hit.
  const binTarget: Box = {
    x: (size.w / 2 - BIN / 2 - BIN_REACH) / Math.max(1, size.w),
    y: 0,
    w: (BIN + BIN_REACH * 2) / Math.max(1, size.w),
    h: (space.md + BIN + BIN_REACH) / Math.max(1, size.h),
  };
  const movedBox = (was: Lifted, x: number, y: number): Box => ({
    ...was.box,
    x: was.box.x + x / size.w,
    y: was.box.y + y / size.h,
  });
  const move = (x: number, y: number) => {
    dx.set(x);
    dy.set(y);
    if (lifted && lifted.kind !== 'note') setOverBin(droppedOn(movedBox(lifted, x, y), binTarget));
  };
  const drop = (x: number, y: number, cancelled: boolean) => {
    onDragging?.(false);
    setOverBin(false);
    const was = lifted;
    if (!was || cancelled || !householdId || (Math.abs(x) < 2 && Math.abs(y) < 2)) {
      setLifted(null);
      return;
    }
    if (was.kind === 'magnet' && droppedOn(movedBox(was, x, y), binTarget)) {
      // Asked first; the magnet stays where it was until the answer is yes.
      setLifted(null);
      setRemoving(was.key);
      return;
    }
    if (was.kind === 'widget' && droppedOn(movedBox(was, x, y), binTarget)) {
      // Hidden at once, no check: Settings brings it back.
      setLifted(null);
      setWidgetHidden(householdId, was.key as WidgetKind, true)
        .then(() => say('Hidden. Tap + to put it back.', true))
        .catch((e: Error) => say(e.message));
      return;
    }
    if (was.kind === 'custom' && droppedOn(movedBox(was, x, y), binTarget)) {
      // Off at once, no check: a new one is a tap away on the + sheet.
      setLifted(null);
      removeCustomMagnet(householdId, was.key)
        .then(() => say('Removed.', true))
        .catch((e: Error) => say(e.message));
      return;
    }
    const to = dropOnDoor(room, movedBox(was, x, y), keepClear);
    // The door moves at once (and back again if saving fails), so the lifted copy can go straight away.
    const saving =
      was.kind === 'note'
        ? moveNote(householdId, to.x, to.y)
        : was.kind === 'widget'
          ? moveWidget(householdId, was.key as WidgetKind, to.x, to.y)
          : was.kind === 'custom'
            ? moveCustomMagnet(householdId, was.key, to.x, to.y)
            : moveMagnet(householdId, was.key, to.x, to.y);
    setLifted(null);
    saving.catch((e: Error) => say(e.message));
  };
  const mover = (kind: Lifted['kind'], key: string, box: Box, onTap: () => void) => ({
    enabled: editable,
    onTap,
    onLift: () => lift({ kind, key, box }),
    onMove: move,
    onDrop: drop,
  });
  const liftedMagnet = lifted?.kind === 'magnet' ? look?.magnets.find((m) => m.path === lifted.key) : undefined;
  const liftedCustom = lifted?.kind === 'custom' ? customBoxes.find((c) => c.m.id === lifted.key) : undefined;

  return (
    <View
      // On Home the swinging doors stay inside the fridge: in perspective their free edges grow and poked out below
      // it (owner report 2026-12-21). The welcome animation keeps them unclipped, standing open in view.
      style={[styles.frame, !showcase && styles.clip]}
      onLayout={(e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {/* Behind the doors, so the note and magnets on them are their own buttons, not buttons inside a button. */}
      {showcase ? null : (
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={name ? `Welcome back, ${name}. Open the fridge` : 'Open the fridge'}
          onPress={onOpen}
        />
      )}
      {/* The welcome animation stops the doors part way and lights the inside itself. */}
      {showcase ? null : <Glow door={door} />}
      {size.w > 0
        ? panels.map((p, i) => (
            <Door
              key={i}
              panel={p}
              door={door}
              colour={body}
              size={size}
              solid={showcase}
              decor={
                <>
                  {i === 0 ? (
                    <View style={styles.brand}>
                      <View style={styles.brandDot} />
                      <AppText style={[styles.brandText, { color: ink }]}>{appConfig.appName.toUpperCase()}</AppText>
                    </View>
                  ) : null}
                  {i === hello && !showcase ? (
                    <View style={[styles.greeting, { top: p.h * size.h * (p.y === 0 ? 0.42 : 0.25) }]}>
                      <AppText style={[styles.hello, { color: quiet }]}>{name ? 'Welcome back,' : 'Welcome back'}</AppText>
                      {name ? (
                        <AppText
                          style={[styles.name, p.w < 1 && styles.nameNarrow, { color: ink }]}
                          numberOfLines={2}
                        >
                          {name}
                        </AppText>
                      ) : null}
                    </View>
                  ) : null}
                  <Handle panel={p} size={size} />
                </>
              }
            >
              {magnetsOn(i).map(({ m, n }) => (
                <Magnet
                  key={m.path}
                  magnet={m}
                  url={look?.urls[m.path]}
                  tilt={TILTS[n % TILTS.length]!}
                  panel={p}
                  size={size}
                  hidden={lifted?.key === m.path}
                  mover={mover('magnet', m.path, m, onOpen)}
                />
              ))}
              {showNote && i === notePanel ? (
                <Note
                  text={noteText}
                  box={noteBox}
                  panel={p}
                  size={size}
                  hidden={lifted?.kind === 'note'}
                  editable={editable}
                  mover={mover('note', 'note', noteBox, editable ? () => setEditing(true) : onOpen)}
                />
              ) : null}
              {widgetBoxes
                .filter((w) => w.panel === i)
                .map((w) => (
                  <Widget
                    key={w.kind}
                    box={w.box}
                    panel={p}
                    size={size}
                    hidden={lifted?.kind === 'widget' && lifted.key === w.kind}
                    label={eatFirstLabel(pick)}
                    hint={editable ? 'Double tap to open it. Hold to move it.' : undefined}
                    mover={mover('widget', w.kind, w.box, openWidget(w.kind))}
                  >
                    <EatFirstFace pick={pick} height={w.box.h * size.h} />
                  </Widget>
                ))}
              {customBoxes
                .filter((c) => c.panel === i)
                .map((c) => (
                  <Made
                    key={c.m.id}
                    magnet={c.m}
                    box={c.box}
                    // Long word magnets lean less, so their corners stay on the door.
                    tilt={TILTS[(c.n + 3) % TILTS.length]! / (c.m.kind === 'word' ? 2.5 : 1)}
                    panel={p}
                    size={size}
                    hidden={lifted?.kind === 'custom' && lifted.key === c.m.id}
                    editable={editable}
                    mover={mover('custom', c.m.id, c.box, onOpen)}
                  >
                    <CustomMagnetFace magnet={c.m} url={c.m.kind === 'photo' ? look?.urls[c.m.path] : undefined} px={c.px.w} />
                  </Made>
                ))}
            </Door>
          ))
        : null}
      {lifted && lifted.kind !== 'note' ? <Bin hot={overBin} verb={lifted.kind === 'widget' ? 'hide' : 'remove'} /> : null}
      {lifted && size.w > 0 ? (
        <Floating
          box={lifted.box}
          size={size}
          dx={dx}
          dy={dy}
          tilt={lifted.kind === 'note' ? NOTE_TILT : lifted.kind === 'widget' ? WIDGET_TILT : 0}
          round={lifted.kind === 'custom'}
        >
          {lifted.kind === 'note' ? (
            <NoteFace text={noteText} />
          ) : lifted.kind === 'widget' ? (
            <EatFirstFace pick={pick} height={lifted.box.h * size.h} />
          ) : liftedCustom ? (
            <CustomMagnetFace
              magnet={liftedCustom.m}
              url={liftedCustom.m.kind === 'photo' ? look?.urls[liftedCustom.m.path] : undefined}
              px={liftedCustom.px.w}
            />
          ) : liftedMagnet && look?.urls[liftedMagnet.path] ? (
            <Image source={{ uri: look.urls[liftedMagnet.path] }} style={styles.fill} />
          ) : null}
        </Floating>
      ) : null}
      {showcase ? null : (
        <OpenButton door={door} onMeasure={setButton} onAdd={editable && !lifted ? () => setAdding(true) : undefined} />
      )}
      {problem ? (
        <View pointerEvents="none" style={[styles.problem, good && styles.news]} accessibilityLiveRegion="polite">
          <AppText style={[styles.problemText, good && styles.newsText]}>{problem}</AppText>
        </View>
      ) : null}
      {removing && householdId ? (
        <RemoveMagnetSheet householdId={householdId} path={removing} onClose={() => setRemoving(null)} />
      ) : null}
      {adding && householdId ? (
        <AddMagnetSheet
          householdId={householdId}
          hiddenWidgets={hiddenWidgets}
          count={look?.custom.length ?? 0}
          frontWidth={size.w}
          place={placeNew}
          onDone={(m) => say(m, true)}
          onClose={() => setAdding(false)}
        />
      ) : null}
      {editing && householdId ? (
        <NoteSheet householdId={householdId} text={noteText} onClose={() => setEditing(false)} />
      ) : null}
    </View>
  );
}

/**
 * The magnet or note being dragged, drawn above every door so a seam never cuts it, a little bigger as if lifted
 * off the door (not under Reduce Motion). It follows the finger on the UI thread.
 */
function Floating({
  box,
  size,
  dx,
  dy,
  tilt,
  round = false,
  children,
}: {
  box: Box;
  size: Size;
  dx: SharedValue<number>;
  dy: SharedValue<number>;
  tilt: number;
  /** Made magnets draw their own shape, so the lifted copy is not clipped to a square. */
  round?: boolean;
  children: React.ReactNode;
}) {
  const still = useReducedMotion();
  // A lifted magnet wiggles, like an app icon being moved, so it reads as "picked up" (owner request 2026-12-18).
  // Reduce Motion: no wiggle and no growing; the X and its words still show it can be removed.
  const wiggle = useSharedValue(0);
  useEffect(() => {
    if (still) return;
    wiggle.set(withRepeat(withSequence(withTiming(-WIGGLE, { duration: 90 }), withTiming(WIGGLE, { duration: 90 })), -1, true));
    return () => cancelAnimation(wiggle);
  }, [still, wiggle]);
  const follow = useAnimatedStyle(() => ({
    transform: [
      { translateX: dx.get() },
      { translateY: dy.get() },
      { scale: still ? 1 : 1.08 },
      { rotate: `${tilt + wiggle.get()}deg` },
    ],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.floating,
        round && styles.floatingFree,
        { left: box.x * size.w, top: box.y * size.h, width: box.w * size.w, height: box.h * size.h },
        follow,
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** The X a dragged magnet can be let go on to remove it. It turns red with the magnet over it. */
function Bin({ hot, verb }: { hot: boolean; verb: 'remove' | 'hide' }) {
  return (
    <View pointerEvents="none" style={styles.binWrap} accessibilityLiveRegion="polite">
      <View style={[styles.bin, hot && styles.binHot]}>
        <Icon name="close" color={hot ? colors.onInk : colors.danger} size={28} />
      </View>
      <AppText style={styles.binText}>{hot ? `Let go to ${verb}` : `Drag to X to ${verb}`}</AppText>
    </View>
  );
}

/** The warm fridge light: it rises as the doors start to move and fades as the food comes into view. */
function Glow({ door }: { door: SharedValue<number> }) {
  const still = useReducedMotion();
  const style = useAnimatedStyle(() => ({
    opacity: still ? 0 : interpolate(door.get(), [0, 0.3, 0.75, 1], [0, 0.9, 0.5, 0], 'clamp'),
  }));
  return <Animated.View pointerEvents="none" style={[styles.glow, style]} />;
}

/** The visible way in: a lime pill at the foot of the fridge. It fades as soon as the doors move. */
function OpenButton({
  door,
  onMeasure,
  onAdd,
}: {
  door: SharedValue<number>;
  onMeasure: (box: { x: number; w: number; h: number }) => void;
  /** People get a + beside it to add a magnet (decision 0027); fridge screens do not. */
  onAdd?: () => void;
}) {
  const fade = useAnimatedStyle(() => ({ opacity: interpolate(door.get(), [0, 0.15], [1, 0], 'clamp') }));
  // The + can be pressed only while the doors are shut, so an invisible button never catches a tap.
  const [shut, setShut] = useState(true);
  useAnimatedReaction(
    () => door.get() < 0.05,
    (now, before) => {
      if (now !== before) scheduleOnRN(setShut, now);
    },
  );
  return (
    <Animated.View pointerEvents="box-none" style={[styles.openWrap, fade]}>
      <View
        pointerEvents="box-none"
        style={styles.openRow}
        onLayout={(e: LayoutChangeEvent) => {
          const { x, width, height } = e.nativeEvent.layout;
          onMeasure({ x, w: width, h: height });
        }}
      >
        <View pointerEvents="none" style={styles.open}>
          <Icon name="fridge" color={colors.ink} size={18} />
          <AppText style={styles.openText}>Open fridge</AppText>
        </View>
        {onAdd ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add a magnet"
            accessibilityHint="Stickers, words or a photo, or put back one you took off"
            onPress={shut ? onAdd : undefined}
            disabled={!shut}
            hitSlop={8}
            style={({ pressed }) => [styles.add, pressed && styles.addPressed]}
          >
            <Icon name="plus" color={colors.ink} size={22} />
          </Pressable>
        ) : null}
      </View>
    </Animated.View>
  );
}

/** Round only the corners that are the fridge's own corners; where doors meet, the corners are softer. */
function corners(p: DoorPanel) {
  const top = p.y === 0;
  const bottom = p.y + p.h >= 0.999;
  const left = p.x === 0;
  const right = p.x + p.w >= 0.999;
  return {
    borderTopLeftRadius: top && left ? RADIUS : INNER_RADIUS,
    borderTopRightRadius: top && right ? RADIUS : INNER_RADIUS,
    borderBottomLeftRadius: bottom && left ? RADIUS : INNER_RADIUS,
    borderBottomRightRadius: bottom && right ? RADIUS : INNER_RADIUS,
  };
}

function Door({
  panel,
  door,
  colour,
  size,
  decor,
  children,
  solid = false,
}: {
  panel: DoorPanel;
  door: SharedValue<number>;
  colour: string;
  size: { w: number; h: number };
  /** What is painted on the door; touches go through it to the "open" button behind. */
  decor: React.ReactNode;
  /** What can be touched on the door: magnets and the note. */
  children: React.ReactNode;
  /** Stays fully drawn while it swings (the welcome animation stops part way, with the doors in view). */
  solid?: boolean;
}) {
  const sign = panel.hinge === 'right' ? 1 : -1;
  const still = useReducedMotion();
  const turn = useAnimatedStyle(() => {
    const p = door.get();
    if (still) return { opacity: 1 - p, transform: [] };
    return {
      opacity: solid ? 1 : interpolate(p, [0.7, 1], [1, 0], 'clamp'),
      transform: [{ perspective: 1100 }, { rotateY: `${sign * OPEN_DEG * p}deg` }],
    };
  });
  const box = doorBox(panel, size);
  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.door,
        box,
        corners(panel),
        { backgroundColor: colour, transformOrigin: `${panel.hinge} center` },
        turn,
      ]}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={[styles.shine, panel.hinge === 'right' ? styles.shineRight : styles.shineLeft]} />
        {decor}
      </View>
      {children}
    </Animated.View>
  );
}

/** Where a door sits in the fridge, in points, leaving the seam between doors. */
function doorBox(panel: DoorPanel, size: Size) {
  const half = GAP / 2;
  return {
    left: panel.x * size.w + (panel.x > 0 ? half : 0),
    top: panel.y * size.h + (panel.y > 0 ? half : 0),
    width: panel.w * size.w - (panel.x > 0 ? half : 0) - (panel.x + panel.w < 0.999 ? half : 0),
    height: panel.h * size.h - (panel.y > 0 ? half : 0) - (panel.y + panel.h < 0.999 ? half : 0),
  };
}

/** Turns a spot on the whole fridge front (fractions) into points inside one door, past its outline. */
function onDoor(box: Box, panel: DoorPanel, size: Size) {
  const d = doorBox(panel, size);
  return {
    left: box.x * size.w - d.left - OUTLINE,
    top: box.y * size.h - d.top - OUTLINE,
    width: box.w * size.w,
    height: box.h * size.h,
  };
}

/**
 * Outlined handle on the opening side of each door: freezers above the fridge have it low, doors below a freezer
 * have it high, so the handles sit near the seam like the video's fridge.
 */
function Handle({ panel, size }: { panel: DoorPanel; size: { w: number; h: number } }) {
  const doorH = panel.h * size.h;
  const height = Math.min(140, Math.max(44, doorH * 0.35));
  const freezerAbove = panel.kind === 'freezer' && panel.y === 0 && panel.h < 1;
  const top = freezerAbove ? doorH - height - space.lg : panel.y > 0 ? space.lg : Math.min(80, doorH * 0.12);
  return (
    <View
      style={[
        styles.handle,
        { height, top },
        panel.hinge === 'right' ? { left: space.md } : { right: panel.w < 1 ? space.md : space.lg },
      ]}
    />
  );
}

type Mover = Parameters<typeof useHoldToMove>[0];

function Magnet({
  magnet,
  url,
  tilt,
  panel,
  size,
  hidden,
  mover,
}: {
  magnet: DoorMagnet;
  url: string | undefined;
  tilt: number;
  panel: DoorPanel;
  size: Size;
  hidden: boolean;
  mover: Mover;
}) {
  const touch = useHoldToMove(mover);
  if (!url) return null;
  return (
    <View
      {...touch}
      style={[
        styles.magnet,
        onDoor(magnet, panel, size),
        { transform: [{ rotate: `${tilt}deg` }] },
        hidden && styles.hidden,
      ]}
    >
      <Image source={{ uri: url }} accessibilityIgnoresInvertColors style={styles.fill} />
    </View>
  );
}

/** The sticky note: yellow, a little crooked, in the household's words. Tap to write, hold to move. */
function Note({
  text,
  box,
  panel,
  size,
  hidden,
  editable,
  mover,
}: {
  text: string | null;
  box: Box;
  panel: DoorPanel;
  size: Size;
  hidden: boolean;
  editable: boolean;
  mover: Mover;
}) {
  const touch = useHoldToMove(mover);
  return (
    <View
      {...touch}
      accessible
      accessibilityRole="button"
      accessibilityLabel={text ? `Sticky note: ${text}` : 'Write a sticky note'}
      accessibilityHint={editable ? 'Double tap to write on it. Hold to move it.' : undefined}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={() => mover.onTap()}
      style={[styles.note, onDoor(box, panel, size), { transform: [{ rotate: `${NOTE_TILT}deg` }] }, hidden && styles.hidden]}
    >
      <NoteFace text={text} />
    </View>
  );
}

/** A widget on the door: tap to use it, hold to move it. What it shows is its children. */
function Widget({
  box,
  panel,
  size,
  hidden,
  label,
  hint,
  mover,
  children,
}: {
  box: Box;
  panel: DoorPanel;
  size: Size;
  hidden: boolean;
  label: string;
  hint: string | undefined;
  mover: Mover;
  children: React.ReactNode;
}) {
  const touch = useHoldToMove(mover);
  return (
    <View
      {...touch}
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={() => mover.onTap()}
      style={[styles.note, onDoor(box, panel, size), { transform: [{ rotate: `${WIDGET_TILT}deg` }] }, hidden && styles.hidden]}
    >
      {children}
    </View>
  );
}

/** A magnet someone made: a sticker, words or a photo. Hold to move it; tapping opens the fridge like the door. */
function Made({
  magnet,
  box,
  tilt,
  panel,
  size,
  hidden,
  editable,
  mover,
  children,
}: {
  magnet: CustomMagnet;
  box: Box;
  tilt: number;
  panel: DoorPanel;
  size: Size;
  hidden: boolean;
  editable: boolean;
  mover: Mover;
  children: React.ReactNode;
}) {
  const touch = useHoldToMove(mover);
  return (
    <View
      {...touch}
      accessible
      accessibilityRole="button"
      accessibilityLabel={customMagnetLabel(magnet)}
      accessibilityHint={editable ? 'Double tap to open the fridge. Hold to move it.' : undefined}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={() => mover.onTap()}
      style={[styles.note, onDoor(box, panel, size), { transform: [{ rotate: `${tilt}deg` }] }, hidden && styles.hidden]}
    >
      {children}
    </View>
  );
}

function NoteFace({ text }: { text: string | null }) {
  return (
    <View style={styles.noteFace}>
      <View style={styles.noteTape} />
      <AppText
        style={[styles.noteText, !text && styles.noteEmpty]}
        numberOfLines={5}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        maxFontSizeMultiplier={1.2}
      >
        {text ?? 'Tap to write a note'}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { ...StyleSheet.absoluteFill },
  clip: { overflow: 'hidden', borderRadius: RADIUS },
  glow: { ...StyleSheet.absoluteFill, borderRadius: RADIUS, backgroundColor: fridgeArt.glow },
  door: {
    position: 'absolute',
    overflow: 'hidden',
    borderWidth: OUTLINE,
    borderColor: fridgeArt.outline,
    backfaceVisibility: 'hidden',
  },
  shine: {
    position: 'absolute',
    top: space.md,
    bottom: space.md,
    width: 6,
    borderRadius: 3,
    backgroundColor: fridgeArt.shine,
    opacity: 0.35,
  },
  shineLeft: { left: space.sm },
  shineRight: { right: space.sm },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.sm, position: 'absolute', top: space.xl, left: space.xl },
  brandDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.lime,
    borderWidth: 1.5,
    borderColor: fridgeArt.outline,
  },
  brandText: { fontFamily: fonts.heading, fontSize: 18, letterSpacing: 3 },
  greeting: { position: 'absolute', left: space.xl, right: 56, gap: space.xs },
  hello: { fontFamily: fonts.body, fontSize: 18, lineHeight: 24 },
  name: { fontFamily: fonts.heading, fontSize: 40, lineHeight: 44, letterSpacing: -0.8 },
  nameNarrow: { fontSize: 28, lineHeight: 32 },
  handle: {
    position: 'absolute',
    width: 12,
    borderRadius: 6,
    backgroundColor: fridgeArt.handle,
    borderWidth: 2.5,
    borderColor: fridgeArt.outline,
  },
  openWrap: { position: 'absolute', left: 0, right: 0, bottom: space.xl, alignItems: 'center' },
  openRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  add: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 2.5,
    borderColor: fridgeArt.outline,
  },
  addPressed: { transform: [{ scale: 0.94 }] },
  open: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
    borderRadius: radii.pill,
    backgroundColor: colors.lime,
    borderWidth: 2.5,
    borderColor: fridgeArt.outline,
  },
  openText: { fontFamily: fonts.heading, fontSize: 16, color: colors.ink },
  magnet: { position: 'absolute', borderRadius: 4, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  fill: { ...StyleSheet.absoluteFill },
  hidden: { opacity: 0 },
  floating: { position: 'absolute', borderRadius: 4, overflow: 'hidden' },
  floatingFree: { borderRadius: 0, overflow: 'visible' },
  note: { position: 'absolute' },
  noteFace: {
    flex: 1,
    padding: space.sm,
    paddingTop: space.md,
    borderRadius: 6,
    backgroundColor: colors.lime,
    borderWidth: 2.5,
    borderColor: fridgeArt.outline,
  },
  noteTape: {
    position: 'absolute',
    top: -6,
    alignSelf: 'center',
    width: 36,
    height: 12,
    borderRadius: 3,
    backgroundColor: fridgeArt.shine,
    opacity: 0.7,
  },
  noteText: { fontFamily: fonts.bodyBold, fontSize: 15, lineHeight: 19, color: colors.ink },
  noteEmpty: { fontFamily: fonts.bodyMedium, color: colors.muted },
  binWrap: { position: 'absolute', top: space.md, left: 0, right: 0, alignItems: 'center', gap: space.xs },
  bin: {
    width: BIN,
    height: BIN,
    borderRadius: BIN / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.dangerTint,
    borderWidth: 2.5,
    borderColor: fridgeArt.outline,
  },
  binHot: { backgroundColor: colors.danger, transform: [{ scale: 1.12 }] },
  binText: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.ink,
    backgroundColor: colors.surface,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  problem: {
    position: 'absolute',
    top: space.md,
    left: space.lg,
    right: space.lg,
    padding: space.sm,
    borderRadius: radii.md,
    backgroundColor: colors.dangerTint,
  },
  news: { backgroundColor: colors.surface, borderWidth: 2, borderColor: fridgeArt.outline },
  newsText: { color: colors.ink },
  problemText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.danger, textAlign: 'center' },
});
