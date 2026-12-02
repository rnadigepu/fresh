// Fridge Mode: the front camera, because a mounted phone's back faces the door, with a hands-free countdown.
import { ScanScreen } from '@/features/scan/scan-flow';

export default function FridgeScan() {
  return <ScanScreen initial="fridge" handsFree />;
}
