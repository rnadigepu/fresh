import { Stack } from 'expo-router';
import { colors } from '@fresh/ui';

export default function OnboardingLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.cream } }} />;
}
