import type { ExpoConfig } from 'expo/config';
import { appConfig } from '@fresh/config';
import { colors } from '@fresh/ui';

// App name comes from packages/config (OWNER DECISION: final name not chosen).
// Bundle identifiers and the EAS project id are added in a later step once the owner chooses them.
const config: ExpoConfig = {
  name: appConfig.appName,
  slug: 'fresh',
  scheme: 'fresh',
  version: '0.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  backgroundColor: colors.cream,
  ios: { supportsTablet: false },
  android: {
    adaptiveIcon: {
      backgroundColor: colors.cream,
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  plugins: [
    'expo-router',
    'expo-font',
    ['expo-splash-screen', { backgroundColor: colors.cream, image: './assets/splash-icon.png', imageWidth: 160 }],
  ],
  experiments: { typedRoutes: true },
};

export default config;
