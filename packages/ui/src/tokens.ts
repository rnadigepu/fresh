// Design tokens: the "Bento Electric" system chosen by the owner on 2026-12-03 (docs/design/bento/fresh_design_system.md).
// The ONLY place colours, fonts and sizes are defined. Components must read from here; never hard-code a colour.

export const colors = {
  background: '#F5F5F2', // chalk canvas
  surface: '#FFFFFF', // cards
  tile: '#ECECE8', // quiet tiles, inputs, inactive chips
  bar: '#E4E4DE', // resting chart bars and progress tracks
  border: '#E0E0DA', // 1px card borders
  outline: '#73756F', // empty checkboxes and radio rings
  ink: '#111211', // text, and the black focal tiles and primary buttons
  muted: '#5C5E5A', // secondary text on light
  onInk: '#FFFFFF', // text on ink
  onInkMuted: '#A8ABA4', // secondary text on ink
  panel: '#1A1C19', // cards on an ink screen
  panelRaised: '#2C2E2A', // round buttons on an ink screen
  lime: '#BEF264', // Fridge Mode, live status, selected; also accents on ink
  success: '#3F6212', // green text on light
  amber: '#78350F', // expiring-soon text
  amberTint: '#FEF3C7', // expiring-soon background
  danger: '#BA1A1A', // errors and destructive actions
  dangerTint: '#FFDAD6', // error background
} as const;

export type ColorToken = keyof typeof colors;

// Soft tiles behind food pictures, one per colour family of the food (owner request 2026-12-05).
// Families come from foodColourFor in packages/domain. Pale enough that the ink outline always reads.
export const foodTints = {
  red: '#FDE0DC',
  orange: '#FFE4CC',
  yellow: '#FFF1B8',
  green: '#DCF2D0',
  purple: '#EADFF7',
  pink: '#FCE1EA',
  brown: '#EEDFD0',
  cream: '#F6EEDC',
  blue: '#DAE9F7',
  neutral: '#ECECE8',
} as const;

export type FoodTint = keyof typeof foodTints;

// Font family names as registered by the app's font loader (see apps/mobile/src/app/_layout.tsx).
export const fonts = {
  heading: 'SpaceGrotesk_700Bold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodyBold: 'Inter_600SemiBold',
  mono: 'JetBrainsMono_600SemiBold',
} as const;

export const fontSizes = {
  mono: 11,
  caption: 12,
  small: 14,
  body: 16,
  title: 16,
  section: 18,
  heading: 24,
  display: 28,
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 32 } as const;

export const radii = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 } as const;

// Accessibility minimums (48, from the Bento design system).
export const minTouchTarget = 48;
export const minContrastRatio = 4.5;

/** The floating dock is the only thing with a shadow. */
export const dockShadow = '0px 6px 18px rgba(17, 18, 17, 0.12)';
