// Hold, then drag (owner request 2026-12-16, decision 0024): a magnet or the sticky note lifts after a short hold
// and follows the finger until let go. A quick tap stays a tap (it opens the fridge, or edits the note), and a
// finger that slides before the hold is done is let go, so the page still scrolls. Built on React Native's own touch
// handlers, so no extra native library is needed.
import { useEffect, useRef } from 'react';
import type { GestureResponderEvent, ViewProps } from 'react-native';

/** How long to hold before the item lifts, and how far a finger may wander while holding. */
const HOLD_MS = 350;
const SLOP = 8;

export type HoldToMove = {
  /** False on a fridge screen: holding does nothing, a tap is still a tap. */
  enabled: boolean;
  onTap: () => void;
  onLift: () => void;
  onMove: (dx: number, dy: number) => void;
  /** Let go after lifting. `cancelled` when the system took the touch away; put it back where it was. */
  onDrop: (dx: number, dy: number, cancelled: boolean) => void;
};

type Touch = { x: number; y: number; timer: ReturnType<typeof setTimeout> | null; lifted: boolean; wandered: boolean };

export function useHoldToMove(handlers: HoldToMove): ViewProps {
  // Where this touch is: still waiting for the hold, lifted, or slid off before the hold was done.
  const touch = useRef<Touch>({ x: 0, y: 0, timer: null, lifted: false, wandered: false });
  // The timer fires after a render or two, so it calls the newest callbacks, not the ones from when it started.
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });
  // A touch still waiting for its hold when the item goes away must not lift it later.
  useEffect(() => {
    const t = touch.current;
    return () => {
      if (t.timer) clearTimeout(t.timer);
    };
  }, []);

  const stop = () => {
    const t = touch.current;
    if (t.timer) clearTimeout(t.timer);
    t.timer = null;
  };
  const moved = (e: GestureResponderEvent) => ({
    dx: e.nativeEvent.pageX - touch.current.x,
    dy: e.nativeEvent.pageY - touch.current.y,
  });

  return {
    onStartShouldSetResponder: () => true,
    onResponderGrant: (e) => {
      const t = touch.current;
      stop();
      t.x = e.nativeEvent.pageX;
      t.y = e.nativeEvent.pageY;
      t.lifted = false;
      t.wandered = false;
      if (!handlers.enabled) return;
      t.timer = setTimeout(() => {
        t.timer = null;
        if (t.wandered) return;
        t.lifted = true;
        latest.current.onLift();
      }, HOLD_MS);
    },
    onResponderMove: (e) => {
      const t = touch.current;
      const { dx, dy } = moved(e);
      if (t.lifted) handlers.onMove(dx, dy);
      else if (Math.abs(dx) > SLOP || Math.abs(dy) > SLOP) {
        t.wandered = true;
        stop();
      }
    },
    onResponderRelease: (e) => {
      const t = touch.current;
      stop();
      const { dx, dy } = moved(e);
      if (t.lifted) handlers.onDrop(dx, dy, false);
      else if (!t.wandered) handlers.onTap();
      t.lifted = false;
    },
    // Once lifted, nothing else (the page's scrolling) may take the finger away; before that, it may.
    onResponderTerminationRequest: () => !touch.current.lifted,
    onResponderTerminate: () => {
      const t = touch.current;
      stop();
      if (t.lifted) handlers.onDrop(0, 0, true);
      t.lifted = false;
    },
  };
}
