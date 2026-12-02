// Design tokens from DESIGN.md. The ONLY place colours, fonts and sizes are defined.
// Components must read from here; never hard-code a colour anywhere else.

export const colors = {
  tomato: '#C73E1D', // primary action, alerts
  basil: '#1F6B4A', // secondary action, success, active tab
  butter: '#F6C445', // highlights, scan button, calorie ring
  cream: '#FFF6EA', // app background
  ink: '#2A1B14', // text
  muted: '#6E5B4E', // secondary text
  border: '#EBDCCB', // card borders
  alertTint: '#FDE3D8', // low stock background
  warnTint: '#FCE7A8', // use-soon background
  okTint: '#DDF0E4', // fresh background
  surface: '#FFFFFF', // cards on cream
  forest: '#163A2C', // Upgrade screen background (design 15)
  forestRaised: '#2A4D3F', // close button and notes on forest
  // Decorative illustration shapes only (Welcome screen). Never use for text.
  leaf: '#7EBF6B',
  carrot: '#F08A4B',
} as const;

export type ColorToken = keyof typeof colors;

// Font family names as registered by the app's font loader (see apps/mobile/src/app/_layout.tsx).
export const fonts = {
  heading: 'Fraunces_600SemiBold',
  headingBold: 'Fraunces_700Bold',
  body: 'DMSans_400Regular',
  bodyMedium: 'DMSans_500Medium',
  bodyBold: 'DMSans_700Bold',
} as const;

export const fontSizes = {
  caption: 13,
  body: 16,
  title: 20,
  heading: 28,
  display: 40,
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radii = { sm: 8, md: 14, lg: 20, pill: 999 } as const;

// Accessibility minimums from DESIGN.md.
export const minTouchTarget = 44;
export const minContrastRatio = 4.5;
