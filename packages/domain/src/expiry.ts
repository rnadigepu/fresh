export type ExpiryStatus = 'expired' | 'today' | 'soon' | 'ok' | 'none';

const DAY = 24 * 60 * 60 * 1000;

/** Whole calendar days from `now` to `expiry`, using UTC dates. Negative means already expired. */
export function daysLeft(expiryIso: string | null | undefined, now: Date): number | null {
  if (!expiryIso) return null;
  const e = new Date(expiryIso);
  if (Number.isNaN(e.getTime())) return null;
  const a = Date.UTC(e.getUTCFullYear(), e.getUTCMonth(), e.getUTCDate());
  const b = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((a - b) / DAY);
}

export function expiryStatus(expiryIso: string | null | undefined, now: Date, soonDays = 3): ExpiryStatus {
  const d = daysLeft(expiryIso, now);
  if (d === null) return 'none';
  if (d < 0) return 'expired';
  if (d === 0) return 'today';
  return d <= soonDays ? 'soon' : 'ok';
}
