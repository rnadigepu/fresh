// Step 4 (design 05): what you love to eat. All optional; finishing ends sign-up and opens the first scan.
import { router } from 'expo-router';
import { useHousehold } from '@/features/household/household';
import { TastesForm } from '@/features/household/tastes-form';

export default function TastesStep() {
  const h = useHousehold();
  return (
    <TastesForm
      step={4}
      title="What do you love to eat?"
      subtitle="Pick a few so recipes feel like yours."
      submitLabel="Finish and scan my fridge"
      onSaved={async () => {
        await h.finishOnboarding();
        // The gate now shows the main app; open the first scan on top of Home.
        router.replace('/');
        router.push('/scan');
      }}
    />
  );
}
