// Settings > Tastes: change your cuisines, kitchen staples, cooking time and confidence after sign-up
// (owner request 2026-12-02). Recipe ideas use the new cuisines from the next request on.
import { router } from 'expo-router';
import { TastesForm } from '@/features/household/tastes-form';

export default function EditTastes() {
  return (
    <TastesForm
      full
      title="What do you love to eat?"
      subtitle="Change your cuisines any time. Recipe ideas follow your choices."
      submitLabel="Save"
      onSaved={() => router.back()}
    />
  );
}
