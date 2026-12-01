import { router } from 'expo-router';
import { SafetyFlow } from '@/features/household/safety-flow';
import { useHousehold } from '@/features/household/household';

// Edit allergies after sign-up, one person at a time; saving the last person returns to Settings.
export default function EditSafety() {
  const h = useHousehold();
  return <SafetyFlow people={h.peopleIManage} doneLabel="Save" onDone={() => router.back()} />;
}
