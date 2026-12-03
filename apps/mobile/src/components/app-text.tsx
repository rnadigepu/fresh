import { Text, type TextProps } from 'react-native';
import { colors, fonts, fontSizes, type ColorToken } from '@fresh/ui';

type Variant = 'display' | 'heading' | 'section' | 'title' | 'body' | 'small' | 'caption' | 'mono';

const variants = {
  display: { fontFamily: fonts.heading, fontSize: fontSizes.display, lineHeight: 34, letterSpacing: -0.5 },
  heading: { fontFamily: fonts.heading, fontSize: fontSizes.heading, lineHeight: 30, letterSpacing: -0.25 },
  section: { fontFamily: fonts.heading, fontSize: fontSizes.section, lineHeight: 24, letterSpacing: -0.2 },
  title: { fontFamily: fonts.bodyBold, fontSize: fontSizes.title, lineHeight: 22 },
  body: { fontFamily: fonts.body, fontSize: fontSizes.body, lineHeight: 24 },
  small: { fontFamily: fonts.body, fontSize: fontSizes.small, lineHeight: 20 },
  caption: { fontFamily: fonts.body, fontSize: fontSizes.caption, lineHeight: 17 },
  // Tabular tags and numbers: amounts, expiry, steps ("1D LEFT", "STEP 02 / 04").
  mono: {
    fontFamily: fonts.mono,
    fontSize: fontSizes.mono,
    lineHeight: 16,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
} as const;

type Props = TextProps & { variant?: Variant; color?: ColorToken };

// Text that always uses theme fonts and colours. Respects the user's text size setting.
export function AppText({ variant = 'body', color = 'ink', style, ...rest }: Props) {
  const header = variant === 'heading' || variant === 'display' || variant === 'section';
  return (
    <Text
      accessibilityRole={header ? 'header' : undefined}
      style={[variants[variant], { color: colors[color] }, style]}
      {...rest}
    />
  );
}
