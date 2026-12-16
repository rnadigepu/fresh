// Home fridge door signals (owner requests 2026-12-10). The fridge says whether its door is open, so the tab bar shows
// + on Home only then; the + menu's "Fridge" shuts the door again so it can be opened. Tiny shared stores.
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

// After the welcome video the fridge is already open on Home, so it doesn't open twice (owner request 2026-12-16).
let startsOpen = false;

export function fridgeStartsOpenAfterIntro() {
  startsOpen = true;
}

/** True once, for the first Home after the welcome video. */
export function takeFridgeStartsOpen(): boolean {
  const v = startsOpen;
  startsOpen = false;
  return v;
}

const replayListeners = new Set<() => void>();

/** Shut the Home door again; it waits for a tap to open. */
export function replayFridgeDoor() {
  replayListeners.forEach((l) => l());
}

/** The Home fridge listens for replays; returns the way to stop listening. */
export function onFridgeDoorReplay(listener: () => void): () => void {
  replayListeners.add(listener);
  return () => replayListeners.delete(listener);
}
