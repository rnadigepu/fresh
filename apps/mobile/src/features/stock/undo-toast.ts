// "Milk binned · Undo": shown after food is binned, used up or removed (owner request 2026-12-31, decision 0034).
// It and its answer show at the bottom.
// If putting it back fails, the message says why and Undo stays, so it can be tried again.
import { toast } from '@/components/toast';
import { successHaptic } from '@/lib/motion';
import type { IconName } from '@/components/icons';

export function toastWithUndo(text: string, icon: IconName, name: string, undo: () => Promise<void>) {
  const run = async () => {
    try {
      await undo();
      successHaptic();
      toast(`${name} is back in your fridge`, 'check', undefined, true);
    } catch (e) {
      toast(`Not undone. ${(e as Error).message}`, 'close', action);
    }
  };
  const action = { label: 'Undo', accessibilityLabel: `Undo: put back ${name}`, onPress: () => void run() };
  toast(text, icon, action);
}
