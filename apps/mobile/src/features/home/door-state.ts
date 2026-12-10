// Whether the Home fridge door has finished opening. The tab bar keeps Scan, Shopping list and + hidden on Home until
// it has (owner request 2026-12-10). A tiny shared store: the fridge writes it, the tab bar reads it.
import { useSyncExternalStore } from 'react';

let open = false;
const listeners = new Set<() => void>();

export function setFridgeDoorOpen(next: boolean) {
  if (open === next) return;
  open = next;
  listeners.forEach((l) => l());
}

export function useFridgeDoorOpen(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => open,
    () => open,
  );
}
