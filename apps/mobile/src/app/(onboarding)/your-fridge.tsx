// Sign-up step 4 (decision 0022): pick the fridge type and colour for Home. Optional.
import { router } from 'expo-router';
import { FridgeStyleScreen } from '@/features/home/fridge-style-screen';

export default function YourFridgeStep() {
  return <FridgeStyleScreen step={4} onDone={() => router.push('/tastes')} />;
}
