// The ONLY file that talks to Supabase Auth (ARCHITECTURE.md). Adding Apple or Google sign-in later
// (decision 0006) should touch this file and config, not the screens.
// Sign-in is by a code from the email only (owner decision 2026-12-05): no sign-in links.
import { createContext, createElement, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { removeFridgeLookFilesIfLast } from '@/features/home/fridge-look';

export type AuthResult = { ok: true } | { ok: false; message: string };

function friendly(error: { message?: string; code?: string; status?: number } | null): string {
  if (!error) return 'Something went wrong. Please try again.';
  if (error.status === 429 || error.code === 'over_email_send_rate_limit') {
    return 'Too many sign-in emails were requested. The free email service allows only a few per hour, so please wait up to an hour, then ask once and enter the code from the newest email.';
  }
  if (error.code === 'otp_expired' || /expired|invalid/i.test(error.message ?? '')) {
    return 'That code has expired or was already used. Only the code in the newest email works. Ask for a new one if needed.';
  }
  if (/network|fetch/i.test(error.message ?? '')) return 'No connection. Check your internet and try again.';
  return 'Something went wrong. Please try again.';
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export async function sendSignInCode(email: string): Promise<AuthResult> {
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim().toLowerCase(),
    options: { shouldCreateUser: true },
  });
  return error ? { ok: false, message: friendly(error) } : { ok: true };
}

export async function verifySignInCode(email: string, code: string): Promise<AuthResult> {
  const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code, type: 'email' });
  return error ? { ok: false, message: friendly(error) } : { ok: true };
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut({ scope: 'local' });
}

/** Permanently deletes the account and the person's data (server function delete_my_account). */
export async function deleteAccount(): Promise<AuthResult> {
  // The last person's household also loses its magnet cut-outs (decision 0020); the database row cascades.
  const { data: u } = await supabase.auth.getUser();
  if (u.user) await removeFridgeLookFilesIfLast(u.user.id);
  const { error } = await supabase.rpc('delete_my_account');
  if (error) return { ok: false, message: friendly(error) };
  await supabase.auth.signOut({ scope: 'local' });
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Session state for the whole app
// ---------------------------------------------------------------------------
type SessionState = {
  session: Session | null;
  loading: boolean;
};
const SessionContext = createContext<SessionState>({
  session: null,
  loading: true,
});

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setLoading(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return createElement(SessionContext.Provider, { value: { session, loading } }, children);
}

export function useSession(): SessionState {
  return useContext(SessionContext);
}
