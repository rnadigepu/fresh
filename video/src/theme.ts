// The one theme for the opening video. Colours come straight from the app's design tokens
// (packages/ui/src/tokens.ts), so the video always matches the app. Never inline a colour or easing elsewhere.
import { Easing } from 'remotion';
import { colors, foodTints } from '../../packages/ui/src/tokens';

export const theme = {
  colors: {
    bg: colors.background, // chalk canvas, same as the app's splash and first screen
    ink: colors.ink, // fridge body
    panel: colors.panel, // inside of the door
    panelRaised: colors.panelRaised,
    interior: colors.surface, // lit fridge inside
    shelf: colors.border,
    tile: colors.tile,
    muted: colors.muted,
    onInk: colors.onInk,
    onInkMuted: colors.onInkMuted,
    hero: colors.lime, // THE hero colour: the fridge light and the logo mark only
    amber: colors.amber,
    amberTint: colors.amberTint,
  },
  tints: foodTints,
  fonts: {
    display: 'Space Grotesk',
    body: 'Inter',
    mono: 'JetBrains Mono',
  },
  ease: {
    out: Easing.bezier(0.16, 1, 0.3, 1),
    inOut: Easing.bezier(0.83, 0, 0.17, 1),
    in: Easing.bezier(0.7, 0, 0.84, 0),
  },
  spring: {
    snappy: { damping: 14, stiffness: 160, mass: 0.6 },
    smooth: { damping: 20, stiffness: 90, mass: 1 },
    door: { damping: 16, stiffness: 70, mass: 1.1 }, // heavy door, a touch of settle
  },
} as const;
