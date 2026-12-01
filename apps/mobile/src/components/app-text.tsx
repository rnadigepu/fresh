import { Text, type TextProps } from 'react-native';
import { colors, fonts, fontSizes, type ColorToken } from '@fresh/ui';

type Variant = 'display' | 'heading' | 'title' | 'body' | 'caption';

const variants = {
  display: { fontFamily: fonts.headingBold, fontSize: fontSizes.display },
  heading: { fontFamily: fonts.heading, fontSize: fontSizes.heading },
  title: { fontFamily: fonts.bodyBold, fontSize: fontSizes.title },
  body: { fontFamily: fonts.body, fontSize: fontSizes.body },
  caption: { fontFamily: fonts.body, fontSize: fontSizes.caption },
} as const;

type Props = TextProps & { variant?: Variant; color?: ColorToken };

// Text that always uses theme fonts and colours. Respects the user's text size setting.
export function AppText({ variant = 'body', color = 'ink', style, ...rest }: Props) {
  return (
    <Text
      accessibilityRole={variant === 'heading' || variant === 'display' ? 'header' : undefined}
      style={[variants[variant], { color: colors[color] }, style]}
      {...rest}
    />
  );
}
