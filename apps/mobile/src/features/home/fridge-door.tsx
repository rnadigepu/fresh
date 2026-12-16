// The closed fridge on Home, drawn in the style of the Firefly welcome video (owner request 2026-12-16, decision
// 0022): pale doors with a dark cartoon outline, soft outlined handles, and a warm light that spills out as the
// doors swing open. Every household gets this style; the colour and fridge type are theirs (chosen in sign-up or
// Settings, or copied from a fridge photo, decision 0020), and so are the magnets cut out of that photo.
// Each door swings on its own hinge: pairs open from the middle, freezers too, so the food behind is never covered.
// It stays shut until tapped; an "Open fridge" button shows how. With Reduce Motion on, the doors fade instead of
// swinging and there is no glow: fewer and gentler, not none (owner report 2026-12-10).
import { useState } from 'react';
import { Image, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useReducedMotion, type SharedValue } from 'react-native-reanimated';
import { doorPanels, greetingPanel, panelAt, textOn, type DoorPanel } from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, fonts, fridgeArt, fridgeColours, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Icon } from '@/components/icons';
import type { DoorLook, DoorMagnet } from '@/features/home/fridge-look';

const OPEN_DEG = 100;
/** Outer corners of the fridge, and the softer corners where two doors meet. */
const RADIUS = 28;
const INNER_RADIUS = 10;
/** The gap between doors, where the outline of each shows as the seam. */
const GAP = 3;
const OUTLINE = 3;
/** A little tilt per magnet so they look stuck on by hand; fixed per position, never random. */
const TILTS = [-4, 3, -2, 5, -3, 2, -5, 4];

export const DEFAULT_FRIDGE_COLOUR = fridgeColours[0].hex;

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
  const [size, setSize] = useState({ w: 0, h: 0 });
  const panels = doorPanels(look?.doorStyle ?? 'single');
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

  return (
    <Pressable
      style={styles.frame}
      onLayout={(e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      accessibilityRole="button"
      accessibilityLabel={name ? `Welcome back, ${name}. Open the fridge` : 'Open the fridge'}
      onPress={onOpen}
    >
      <Glow door={door} />
      {size.w > 0
        ? panels.map((p, i) => (
            <Door key={i} panel={p} door={door} colour={body} size={size}>
              {i === 0 ? (
                <View style={styles.brand}>
                  <View style={styles.brandDot} />
                  <AppText style={[styles.brandText, { color: ink }]}>{appConfig.appName.toUpperCase()}</AppText>
                </View>
              ) : null}
              {magnetsOn(i).map(({ m, n }) => (
                <Magnet
                  key={m.path}
                  magnet={m}
                  url={look?.urls[m.path]}
                  tilt={TILTS[n % TILTS.length]!}
                  panel={p}
                  size={size}
                />
              ))}
              {i === hello ? (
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
            </Door>
          ))
        : null}
      <OpenButton door={door} />
    </Pressable>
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
  children,
}: {
  panel: DoorPanel;
  door: SharedValue<number>;
  colour: string;
  size: { w: number; h: number };
  children: React.ReactNode;
}) {
  const sign = panel.hinge === 'right' ? 1 : -1;
  const still = useReducedMotion();
  const turn = useAnimatedStyle(() => {
    const p = door.get();
    if (still) return { opacity: 1 - p, transform: [] };
    return {
      opacity: interpolate(p, [0.7, 1], [1, 0], 'clamp'),
      transform: [{ perspective: 1100 }, { rotateY: `${sign * OPEN_DEG * p}deg` }],
    };
  });
  const half = GAP / 2;
  const box = {
    left: panel.x * size.w + (panel.x > 0 ? half : 0),
    top: panel.y * size.h + (panel.y > 0 ? half : 0),
    width: panel.w * size.w - (panel.x > 0 ? half : 0) - (panel.x + panel.w < 0.999 ? half : 0),
    height: panel.h * size.h - (panel.y > 0 ? half : 0) - (panel.y + panel.h < 0.999 ? half : 0),
  };
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.door,
        box,
        corners(panel),
        { backgroundColor: colour, transformOrigin: `${panel.hinge} center` },
        turn,
      ]}
    >
      <View style={[styles.shine, panel.hinge === 'right' ? styles.shineRight : styles.shineLeft]} />
      {children}
    </Animated.View>
  );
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

function Magnet({
  magnet,
  url,
  tilt,
  panel,
  size,
}: {
  magnet: DoorMagnet;
  url: string | undefined;
  tilt: number;
  panel: DoorPanel;
  size: { w: number; h: number };
}) {
  if (!url) return null;
  return (
    <Image
      source={{ uri: url }}
      accessibilityIgnoresInvertColors
      style={[
        styles.magnet,
        {
          left: (magnet.x - panel.x) * size.w,
          top: (magnet.y - panel.y) * size.h,
          width: magnet.w * size.w,
          height: magnet.h * size.h,
          transform: [{ rotate: `${tilt}deg` }],
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  frame: { ...StyleSheet.absoluteFill },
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
  magnet: { position: 'absolute', borderRadius: 4, borderWidth: 1, borderColor: colors.border },
});
