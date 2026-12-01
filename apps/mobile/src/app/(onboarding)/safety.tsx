import { router } from 'expo-router';
import { SafetyFlow } from '@/features/household/safety-flow';
import { useHousehold } from '@/features/household/household';

export default function SafetyStep() {
  const h = useHousehold();
  return (
    <SafetyFlow
      step={2}
      people={h.peopleIManage}
      // If onboarding was already finished (someone new was added), the gate returns to the main app by itself.
      onDone={() => {
        if (!h.onboarded) router.push('/health');
      }}
    />
  );
}
