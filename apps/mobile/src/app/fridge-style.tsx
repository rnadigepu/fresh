// Settings > Your fridge on Home > Change type and colour (decision 0022).
import { router } from 'expo-router';
import { FridgeStyleScreen } from '@/features/home/fridge-style-screen';

export default function FridgeStyleSettings() {
  return <FridgeStyleScreen onDone={() => (router.canGoBack() ? router.back() : router.replace('/'))} />;
}
