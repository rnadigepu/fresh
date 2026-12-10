// The closed door on Home (owner requests 2026-12-10, decision 0020). Without a fridge look it is the app's ink door.
// With one it takes the household's real fridge colour, handle colour and door style (one door, two doors, or a
// freezer door above or below), and carries their magnets, cut out of their photo, where they sit on the real door.
// The greeting reads on any colour: light or dark text is chosen by contrast (textOn in @fresh/domain).
// Two-door fridges open both ways from the middle. It stays shut until tapped; an "Open fridge" button shows how. With Reduce Motion on, the door fades away
// instead of swinging: fewer and gentler, not none (owner report 2026-12-10).
import { useState } from 'react';
import { Image, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useReducedMotion, type SharedValue } from 'react-native-reanimated';
import { textOn } from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, fonts, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Icon } from '@/components/icons';
import type { DoorLook, DoorMagnet } from '@/features/home/fridge-look';

const OPEN_DEG = 100;
const RADIUS = 28;
/** A little tilt per magnet so they look stuck on by hand; fixed per position, never random. */
const TILTS = [-4, 3, -2, 5, -3, 2, -5, 4];

type Leaf = 'full' | 'left' | 'right';

export function FridgeDoor({
  door,
  look,
  name,
  onOpen,
}: {
  door: SharedValue<number>;
  look: DoorLook | null;
  name: string;
  onOpen: () => void;
}) {
  const [width, setWidth] = useState(0);
  const style = look?.doorStyle ?? 'single';
  const twoLeaves = style === 'french' || style === 'side_by_side';
  const body = look?.bodyColour ?? colors.ink;
  const light = look?.bodyColour ? textOn(look.bodyColour) === 'light' : true;
  const ink = light ? colors.onInk : colors.ink;
  const quiet = light ? colors.onInkMuted : colors.muted;
  const handle = look?.handleColour ?? colors.panelRaised;
  // The real door's shape, fitted to the width: magnets and the freezer line keep their places on it.
  const doorHeight = width / (look?.doorAspect ?? 0.6);

  const greeting = (
    <View style={[styles.greeting, twoLeaves && styles.greetingNarrow]}>
      <AppText style={[styles.hello, { color: quiet }]}>{name ? 'Welcome back,' : 'Welcome back'}</AppText>
      {name ? (
        <AppText style={[styles.name, twoLeaves && styles.nameNarrow, { color: ink }]} numberOfLines={2}>
          {name}
        </AppText>
      ) : null}
    </View>
  );

  const leaf = (which: Leaf) => (
    <DoorLeaf key={which} which={which} door={door} colour={body}>
      {which !== 'right' ? (
        <View style={styles.brand}>
          <View style={styles.brandDot} />
          <AppText style={[styles.brandText, { color: ink }]}>{appConfig.appName.toUpperCase()}</AppText>
        </View>
      ) : null}
      {style === 'top_freezer' || style === 'bottom_freezer' ? (
        <View
          style={[styles.seam, { top: doorHeight * (style === 'top_freezer' ? 0.3 : 0.68), backgroundColor: handle }]}
        />
      ) : null}
      {width > 0 && look
        ? look.magnets
            .map((m, i) => ({ m, i }))
            .filter(({ m }) => sideOf(m) === which || which === 'full')
            .map(({ m, i }) => (
              <Magnet
                key={m.path}
                magnet={m}
                url={look.urls[m.path]}
                tilt={TILTS[i % TILTS.length]!}
                width={width}
                height={doorHeight}
                shiftX={which === 'right' ? -width / 2 : 0}
              />
            ))
        : null}
      {which !== 'right' ? greeting : null}
      <View
        style={[
          styles.handle,
          { backgroundColor: handle },
          which === 'left' ? styles.handleLeftLeaf : which === 'right' ? styles.handleRightLeaf : styles.handleSingle,
          style === 'top_freezer' && { top: doorHeight * 0.36 },
          style === 'bottom_freezer' && { top: space.xxl * 2, height: Math.max(80, doorHeight * 0.4) },
        ]}
      />
    </DoorLeaf>
  );

  return (
    <Pressable
      style={styles.frame}
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      accessibilityRole="button"
      accessibilityLabel={name ? `Welcome back, ${name}. Open the fridge` : 'Open the fridge'}
      onPress={onOpen}
    >
      {twoLeaves ? [leaf('left'), leaf('right')] : leaf('full')}
      <OpenButton door={door} />
    </Pressable>
  );
}

/** The visible way in: a lime pill at the foot of the door. It fades as soon as the door moves. */
function OpenButton({ door }: { door: SharedValue<number> }) {
  const fade = useAnimatedStyle(() => ({ opacity: interpolate(door.get(), [0, 0.15], [1, 0], 'clamp') }));
  return (
    <Animated.View pointerEvents="none" style={[styles.openWrap, fade]}>
      <View style={styles.open}>
        <Icon name="fridge" color={colors.ink} size={18} />
        <AppText style={styles.openText}>Open fridge</AppText>
      </View>
    </Animated.View>
  );
}

const sideOf = (m: DoorMagnet): Leaf => (m.x + m.w / 2 < 0.5 ? 'left' : 'right');

function DoorLeaf({
  which,
  door,
  colour,
  children,
}: {
  which: Leaf;
  door: SharedValue<number>;
  colour: string;
  children: React.ReactNode;
}) {
  const sign = which === 'right' ? 1 : -1;
  const still = useReducedMotion();
  const turn = useAnimatedStyle(() => {
    const p = door.get();
    if (still) return { opacity: 1 - p, transform: [] };
    return {
      opacity: interpolate(p, [0.7, 1], [1, 0], 'clamp'),
      transform: [{ perspective: 1100 }, { rotateY: `${sign * OPEN_DEG * p}deg` }],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.leaf,
        { backgroundColor: colour },
        which === 'left' && styles.leafLeft,
        which === 'right' && styles.leafRight,
        turn,
      ]}
    >
      {children}
    </Animated.View>
  );
}

function Magnet({
  magnet,
  url,
  tilt,
  width,
  height,
  shiftX,
}: {
  magnet: DoorMagnet;
  url: string | undefined;
  tilt: number;
  width: number;
  height: number;
  shiftX: number;
}) {
  if (!url) return null;
  return (
    <Image
      source={{ uri: url }}
      accessibilityIgnoresInvertColors
      style={[
        styles.magnet,
        {
          left: magnet.x * width + shiftX,
          top: magnet.y * height,
          width: magnet.w * width,
          height: magnet.h * height,
          transform: [{ rotate: `${tilt}deg` }],
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  frame: { ...StyleSheet.absoluteFill },
  leaf: {
    ...StyleSheet.absoluteFill,
    borderRadius: RADIUS,
    overflow: 'hidden',
    transformOrigin: 'left center',
    backfaceVisibility: 'hidden',
  },
  leafLeft: { right: '50%', marginRight: 1.5, borderTopRightRadius: 6, borderBottomRightRadius: 6 },
  leafRight: { left: '50%', marginLeft: 1.5, borderTopLeftRadius: 6, borderBottomLeftRadius: 6, transformOrigin: 'right center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.sm, position: 'absolute', top: space.xl, left: space.xl },
  brandDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.lime },
  brandText: { fontFamily: fonts.heading, fontSize: 18, letterSpacing: 3 },
  greeting: { position: 'absolute', left: space.xl, right: 64, top: 240, gap: space.xs },
  greetingNarrow: { right: space.lg },
  hello: { fontFamily: fonts.body, fontSize: 18, lineHeight: 24 },
  name: { fontFamily: fonts.heading, fontSize: 40, lineHeight: 44, letterSpacing: -0.8 },
  nameNarrow: { fontSize: 30, lineHeight: 34 },
  handle: { position: 'absolute', top: 80, width: 8, height: 140, borderRadius: 4 },
  handleSingle: { right: space.lg },
  handleLeftLeaf: { right: space.md },
  handleRightLeaf: { left: space.md },
  seam: { position: 'absolute', left: 0, right: 0, height: 3, opacity: 0.6 },
  openWrap: { position: 'absolute', left: 0, right: 0, bottom: space.xl, alignItems: 'center' },
  open: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
    borderRadius: radii.pill,
    backgroundColor: colors.lime,
  },
  openText: { fontFamily: fonts.heading, fontSize: 16, color: colors.ink },
  magnet: { position: 'absolute', borderRadius: 4, borderWidth: 1, borderColor: colors.border },
});
