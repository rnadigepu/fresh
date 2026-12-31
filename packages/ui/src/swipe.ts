// The feel of a swiped row (decision 0035), as plain sums so they can be tested. Distances are in px, negative to the
// left; speeds are in px per second.

/** Share of the row's width that counts as a full swipe. */
export const FULL_SWIPE = 0.62;
const FLICK_SPEED = 500;
const FLICK_MIN_DRAG = 60;
const FLICK_REACH = 0.75;

/** How much further something travels when let go at this speed, slowing down as a scrolling list does. */
export function project(velocity: number, deceleration = 0.99): number {
  return ((velocity / 1000) * deceleration) / (1 - deceleration);
}

/** Past an edge, follow the finger less and less instead of stopping dead. */
export function rubberband(past: number, size: number, give = 0.55): number {
  if (size <= 0) return 0;
  return (past * size * give) / (size + give * Math.abs(past));
}

export const isFullSwipe = (x: number, width: number): boolean => width > 0 && x < -width * FULL_SWIPE;

/**
 * Where a row goes when the finger lets go: `commit` does the last action, `open` leaves the actions showing and
 * `close` puts the row back. It goes by where the row is heading, not only by where it is.
 */
export function swipeEnd(x: number, velocity: number, width: number, openWidth: number): 'commit' | 'open' | 'close' {
  const end = x + project(velocity);
  const flicked = velocity < -FLICK_SPEED && x < -FLICK_MIN_DRAG && end < -width * FLICK_REACH;
  // Heading back is a change of mind, however far out the row is.
  if (velocity <= FLICK_SPEED && (isFullSwipe(x, width) || flicked)) return 'commit';
  return end < -openWidth / 2 ? 'open' : 'close';
}
