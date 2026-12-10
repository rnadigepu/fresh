// Whether the Home fridge door has finished opening. The tab bar keeps Scan, Shopping list and + hidden on Home until
// it has (owner request 2026-12-10). A tiny shared store: the fridge writes it, the tab bar reads it.
// The + menu's "Fridge" asks the door to close and open again (owner request 2026-12-10).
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

const replayListeners = new Set<() => void>();

/** Close the Home door and play the opening again, food and all. */
export function replayFridgeDoor() {
  replayListeners.forEach((l) => l());
}

/** The Home fridge listens for replays; returns the way to stop listening. */
export function onFridgeDoorReplay(listener: () => void): () => void {
  replayListeners.add(listener);
  return () => replayListeners.delete(listener);
}
