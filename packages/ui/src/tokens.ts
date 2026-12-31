// Design tokens: the turquoise "Fresh Splash" theme (owner request 2026-12-17, decision 0023), in the bright, rounded,
// playful style the owner pointed to (Waterllama), replacing "Bento Electric" (2026-12-03). Whole screens are
// turquoise with white cards; text on turquoise is dark teal, since white on turquoise is not readable (WCAG 4.5:1).
// The ONLY place colours, fonts and sizes are defined. Components must read from here; never hard-code a colour.

export const colors = {
  background: '#4FD8D2', // turquoise screens
  surface: '#FFFFFF', // cards
  tile: '#E3F8F6', // quiet tiles, inputs, inactive chips
  bar: '#C9F0EC', // resting chart bars and progress tracks
  border: '#CDEFEB', // 1px card borders
  outline: '#4F7C79', // empty checkboxes and radio rings
  ink: '#0C2B2A', // text, and the dark focal tiles and primary buttons
  muted: '#1E4E4B', // secondary text
  onInk: '#FFFFFF', // text on ink
  onInkMuted: '#9FC4C1', // secondary text on ink
  panel: '#123A38', // cards on an ink screen
  panelRaised: '#1D4C49', // round buttons on an ink screen
  lime: '#FFD43B', // the accent: sunny yellow since 0023 (name kept so every screen follows); selected, live status
  success: '#14532D', // green text
  amber: '#6B2A06', // expiring-soon text
  amberTint: '#FEF3C7', // expiring-soon background
  danger: '#8B1010', // errors and destructive actions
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

// The Home fridge, drawn in the style of the Firefly welcome video (owner request 2026-12-16, decision 0022):
// pale doors with a dark cartoon outline, soft handles and a warm light inside when it opens.
export const fridgeArt = {
  outline: '#2A2B2E', // door outlines and the seam between doors
  handle: '#A9C9CC', // handles, outlined like the doors
  glow: '#FFE2A8', // the warm light that spills out as the doors open
  shine: '#FFFFFF', // the soft highlight down each door's edge
} as const;

// The opening videos' own turquoise (decision 0028), a touch greener than the app's, so no edge shows around them.
export const introArt = { background: '#3CDDCF' } as const;

// Word magnets people make for the fridge door (decision 0027), one per MAGNET_COLOURS key in packages/domain.
// Bright like toy fridge letters, yet light enough that ink text reads on every one (WCAG 4.5:1).
export const magnetColours = {
  yellow: '#FFD43B',
  red: '#FF9A8F',
  orange: '#FFBE7A',
  green: '#A6E3A1',
  blue: '#9CCBFF',
  purple: '#CDB2FF',
  pink: '#FFB1CF',
  white: '#FFFFFF',
} as const;

// Colours people can pick for their fridge in sign-up or Settings. The first is the video's own blue-grey.
export const fridgeColours = [
  { key: 'firefly', name: 'Firefly blue', hex: '#C9D3D9' },
  { key: 'white', name: 'White', hex: '#F4F4F1' },
  { key: 'cream', name: 'Cream', hex: '#EFE6D2' },
  { key: 'mint', name: 'Mint', hex: '#CFE8DC' },
  { key: 'pink', name: 'Pink', hex: '#F6D6DD' },
  { key: 'butter', name: 'Butter', hex: '#F7E7A6' },
  { key: 'steel', name: 'Steel', hex: '#A3A9AE' },
  { key: 'black', name: 'Black', hex: '#2F3133' },
] as const;

// Font family names as registered by the app's font loader (see apps/mobile/src/app/_layout.tsx).
// Nunito: one rounded, friendly family for headings and text (0023). Weights run a step heavier than usual because
// Nunito is light at the same number.
export const fonts = {
  heading: 'Nunito_900Black',
  body: 'Nunito_500Medium',
  bodyMedium: 'Nunito_700Bold',
  bodyBold: 'Nunito_800ExtraBold',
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

// Rounder than Bento: soft, bubbly cards (0023).
export const radii = { sm: 10, md: 16, lg: 22, xl: 28, pill: 999 } as const;

// Accessibility minimums (48, from the Bento design system).
export const minTouchTarget = 48;
export const minContrastRatio = 4.5;

/** Height of the floating buttons at the bottom, so a message can sit just above them. */
export const dockHeight = 58;
/** The floating dock is the only thing with a shadow. */
export const dockShadow = '0px 6px 18px rgba(12, 43, 42, 0.18)';
