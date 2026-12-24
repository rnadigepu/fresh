import type { ExpoConfig } from 'expo/config';
import { appConfig } from '@fresh/config';
import { colors } from '@fresh/ui';

// App name comes from packages/config (decision 0030). The slug and scheme stay "fresh" so updates and links keep working.
// Bundle identifiers are added once the owner chooses them.
const config: ExpoConfig = {
  name: appConfig.appName,
  owner: 'rnadigepus-team', // Expo account chosen by the owner
  slug: 'fresh',
  scheme: 'fresh',
  version: '0.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  backgroundColor: colors.background,
  ios: { supportsTablet: false },
  android: {
    adaptiveIcon: {
      backgroundColor: colors.background,
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  plugins: [
    'expo-router',
    [
      'expo-camera',
      {
        cameraPermission:
          'The camera is used only when you scan your fridge or a receipt. Photos are read and then discarded, never stored.',
        microphonePermission: false,
        recordAudioAndroid: false,
      },
    ],
    'expo-font',
    ['expo-splash-screen', { backgroundColor: colors.background, image: './assets/splash-icon.png', imageWidth: 160 }],
    [
      'expo-image-picker',
      {
        cameraPermission:
          'The camera is used only when you scan your fridge or a receipt. Photos are read and then discarded, never stored.',
        photosPermission:
          'Choose a photo of your fridge or a receipt to scan. Photos are read and then discarded, never stored.',
        microphonePermission: false,
      },
    ],
  ],
  experiments: { typedRoutes: true },
  // EAS project @rnadigepus-team/fresh. Not a secret.
  extra: { eas: { projectId: '11f477a1-7e14-40d9-8a51-ac401d07d443' } },
  // EAS Update (values from `eas update:configure`). Lets Expo Go open published versions without the laptop.
  updates: { url: 'https://u.expo.dev/11f477a1-7e14-40d9-8a51-ac401d07d443' },
  runtimeVersion: { policy: 'appVersion' },
};

export default config;
