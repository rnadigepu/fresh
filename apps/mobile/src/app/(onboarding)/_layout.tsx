import { useEffect } from 'react';
import { Stack, router } from 'expo-router';
import { colors } from '@fresh/ui';
import { useHousehold } from '@/features/household/household';

export const unstable_settings = { initialRouteName: 'household' };

export default function OnboardingLayout() {
  const { step } = useHousehold();

  // On arrival, resume at the first unfinished required step (domain rule onboardingStep).
  // Later moves between steps are made by the screens themselves.
  useEffect(() => {
    if (step === 'safety') router.replace('/safety');
    else if (step === 'health') router.replace('/health');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />;
}
