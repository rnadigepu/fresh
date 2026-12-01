// The ONLY file that talks to Supabase Auth (ARCHITECTURE.md). Adding Apple or Google sign-in later
// (decision 0006) should touch this file and config, not the screens.
import { createContext, createElement, useContext, useEffect, useState, type ReactNode } from 'react';
import * as Linking from 'expo-linking';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

export type AuthResult = { ok: true } | { ok: false; message: string };

/** Where a sign-in link in the email sends people: the app itself (or Expo Go during development). */
export function signInRedirectUrl(): string {
  return Linking.createURL('auth/callback');
}

function friendly(error: { message?: string; code?: string; status?: number } | null): string {
  if (!error) return 'Something went wrong. Please try again.';
  if (error.status === 429 || error.code === 'over_email_send_rate_limit') {
    return 'Too many codes were requested. Please wait a few minutes and try again.';
  }
  if (error.code === 'otp_expired' || /expired|invalid/i.test(error.message ?? '')) {
    return 'That code did not work. Check it, or ask for a new one.';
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
    options: { shouldCreateUser: true, emailRedirectTo: signInRedirectUrl() },
  });
  return error ? { ok: false, message: friendly(error) } : { ok: true };
}

export async function verifySignInCode(email: string, code: string): Promise<AuthResult> {
  const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code, type: 'email' });
  return error ? { ok: false, message: friendly(error) } : { ok: true };
}

/** Finishes sign-in when the person taps the link in the email instead of typing the code. */
export async function completeSignInFromLink(url: string): Promise<AuthResult> {
  const { queryParams } = Linking.parse(url);
  const code = typeof queryParams?.code === 'string' ? queryParams.code : null;
  if (!code) return { ok: false, message: 'That sign-in link did not work. Please ask for a new code.' };
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  return error ? { ok: false, message: friendly(error) } : { ok: true };
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut({ scope: 'local' });
}

/** Permanently deletes the account and the person's data (server function delete_my_account). */
export async function deleteAccount(): Promise<AuthResult> {
  const { error } = await supabase.rpc('delete_my_account');
  if (error) return { ok: false, message: friendly(error) };
  await supabase.auth.signOut({ scope: 'local' });
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Session state for the whole app
// ---------------------------------------------------------------------------
type SessionState = { session: Session | null; loading: boolean };
const SessionContext = createContext<SessionState>({ session: null, loading: true });

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>({ session: null, loading: true });
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setState({ session: data.session, loading: false }));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setState({ session, loading: false }));
    return () => data.subscription.unsubscribe();
  }, []);
  return createElement(SessionContext.Provider, { value: state }, children);
}

export function useSession(): SessionState {
  return useContext(SessionContext);
}
