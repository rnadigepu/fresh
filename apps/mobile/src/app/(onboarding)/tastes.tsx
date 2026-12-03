// Step 4 (design 05): what you love to eat. All optional; finishing ends sign-up and opens the first scan.
import { router } from 'expo-router';
import { useHousehold } from '@/features/household/household';
import { TastesForm } from '@/features/household/tastes-form';

export default function TastesStep() {
  const h = useHousehold();
  return (
    <TastesForm
      step={4}
      title="What does your home like to eat?"
      subtitle="Pick a few styles so weeknight recipe ideas actually get cooked."
      submitLabel="Open my fridge"
      onSaved={async () => {
        await h.finishOnboarding();
        router.replace('/'); // the gate now shows the main app
      }}
    />
  );
}
