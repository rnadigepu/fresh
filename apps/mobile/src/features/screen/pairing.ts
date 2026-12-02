// Fridge screen pairing (Milestone 7). The old phone signs in anonymously (no email, no password) and claims a
// short code made on a household member's phone. Rules live in migration 20261206010000; this file moves data.
import { supabase } from '@/lib/supabase';

export type Device = {
  id: string;
  name: string;
  pairedAt: string | null;
  lastSeenAt: string | null;
  codeExpiresAt: string | null;
};

const message = (error: { code?: string; message?: string } | null, fallback: string): string => {
  if (!error) return fallback;
  if (error.code === 'FR002') return 'That code is not valid or has expired. Ask for a new one.';
  if (error.code === 'FR001') return 'This phone is already a fridge screen.';
  if (error.code === 'FR003') return 'Your household already has 5 fridge screens. Remove one first.';
  if (error.code === 'FR004') return 'You are not allowed to do that.';
  if (/network|fetch/i.test(error.message ?? '')) return 'No connection. Check the Wi-Fi and try again.';
  return fallback;
};

/** On the old phone: sign in as an anonymous screen (if needed) and claim the code. */
export async function pairThisPhone(code: string): Promise<void> {
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length !== 6) throw new Error('Enter the 6-character code shown on the other phone.');
  const { data } = await supabase.auth.getSession();
  if (!data.session) {
    const { error } = await supabase.auth.signInAnonymously();
    if (error) throw new Error(message(error, 'Could not start the fridge screen. Please try again.'));
  }
  const { error } = await supabase.rpc('claim_device', { p_code: clean });
  if (error) throw new Error(message(error, 'Could not pair this phone. Please try again.'));
}

/** On a person's phone: a 6-character code, valid 10 minutes. */
export async function createPairingCode(householdId: string): Promise<{ code: string; expiresAt: string }> {
  const { data, error } = await supabase.rpc('create_device_code', { p_household: householdId });
  const row = Array.isArray(data) ? data[0] : null;
  if (error || !row) throw new Error(message(error, 'Could not make a pairing code. Please try again.'));
  return { code: row.code, expiresAt: row.expires_at };
}

export async function listDevices(householdId: string): Promise<Device[]> {
  const { data, error } = await supabase
    .from('devices')
    .select('id, name, paired_at, last_seen_at, code_expires_at, revoked_at')
    .eq('household_id', householdId)
    .is('revoked_at', null)
    .order('created_at');
  if (error) throw new Error(message(error, 'Could not load fridge screens.'));
  const now = Date.now();
  return (data ?? [])
    .filter((d) => d.paired_at || (d.code_expires_at && Date.parse(d.code_expires_at) > now))
    .map((d) => ({
      id: d.id,
      name: d.name,
      pairedAt: d.paired_at,
      lastSeenAt: d.last_seen_at,
      codeExpiresAt: d.code_expires_at,
    }));
}

/** Owner only: unpair a screen, or cancel an unused code. */
export async function removeDevice(deviceId: string): Promise<void> {
  const { error } = await supabase.rpc('revoke_device', { p_device: deviceId });
  if (error) throw new Error(message(error, 'Could not remove the fridge screen. Please try again.'));
}

/** On the screen: "still here" for the owner's list. Best effort. */
export async function heartbeat(): Promise<void> {
  await supabase.rpc('device_heartbeat');
}
