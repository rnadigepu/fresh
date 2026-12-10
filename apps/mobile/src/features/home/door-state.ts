// Home fridge door signals. The + menu's "Fridge" shuts the door again so it can be opened (owner requests
// 2026-12-10). A tiny shared store: the tab bar asks, the fridge listens.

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
