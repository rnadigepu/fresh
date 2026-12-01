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
    return 'Too many sign-in emails were requested. The free email service allows only a few per hour, so please wait up to an hour, then ask once and tap the link in the newest email.';
  }
  if (error.code === 'otp_expired' || /expired|invalid/i.test(error.message ?? '')) {
    return 'That sign-in link or code has expired or was already used. Only the newest email works. Ask for a new one if needed.';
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

/** Reads sign-in values from both the query (?code=) and the fragment (#access_token=, #error=). */
function linkParams(url: string): Record<string, string> {
  const out: Record<string, string> = {};
  const [beforeHash, hash = ''] = url.split('#');
  const query = beforeHash?.includes('?') ? beforeHash.slice(beforeHash.indexOf('?') + 1) : '';
  // Parsed by hand: React Native's URLSearchParams has historically been incomplete.
  for (const part of [query, hash]) {
    for (const pair of part.split('&')) {
      if (!pair) continue;
      const i = pair.indexOf('=');
      const key = decodeURIComponent(i < 0 ? pair : pair.slice(0, i));
      const value =
        i < 0
          ? ''
          : decodeURIComponent(
              pair
                .slice(i + 1)
                .split('+')
                .join(' '),
            );
      out[key] = value;
    }
  }
  return out;
}

/** True when a URL that opened the app is a sign-in link coming back from Supabase. */
export function isSignInLink(url: string): boolean {
  const p = linkParams(url);
  return !!(p.code || p.access_token || p.error || p.error_description);
}

/**
 * Finishes sign-in when the person taps the link in the email. Supabase sends the phone back to the app
 * with ?code= (PKCE); older or fallback flows may send #access_token= and #refresh_token=, or #error=.
 */
export async function completeSignInFromLink(url: string): Promise<AuthResult> {
  const p = linkParams(url);
  if (p.error || p.error_description) {
    return { ok: false, message: friendly({ code: p.error_code, message: p.error_description ?? p.error }) };
  }
  if (p.code) {
    const { error } = await supabase.auth.exchangeCodeForSession(p.code);
    return error ? { ok: false, message: friendly(error) } : { ok: true };
  }
  if (p.access_token && p.refresh_token) {
    const { error } = await supabase.auth.setSession({ access_token: p.access_token, refresh_token: p.refresh_token });
    return error ? { ok: false, message: friendly(error) } : { ok: true };
  }
  return { ok: false, message: 'That sign-in link did not work. Please ask for a new email.' };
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
type SessionState = {
  session: Session | null;
  loading: boolean;
  /** Set when a sign-in link opened the app but could not sign the person in. */
  linkError: string | null;
  /** True while a sign-in link that opened the app is being completed. */
  linkPending: boolean;
  clearLinkError: () => void;
};
const SessionContext = createContext<SessionState>({
  session: null,
  loading: true,
  linkError: null,
  linkPending: false,
  clearLinkError: () => {},
});

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [linkPending, setLinkPending] = useState(false);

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

  // Sign-in links are handled here, at the root, so they work however the app was opened (cold start,
  // already running, or Expo Go reloading the update). Each link is used once; codes cannot be reused.
  useEffect(() => {
    const handled = new Set<string>();
    const handle = async (url: string | null) => {
      if (!url || handled.has(url) || !isSignInLink(url)) return;
      handled.add(url);
      setLinkPending(true);
      setLinkError(null);
      const r = await completeSignInFromLink(url);
      setLinkPending(false);
      if (!r.ok) setLinkError(r.message);
    };
    void Linking.getInitialURL().then(handle);
    const sub = Linking.addEventListener('url', (e) => void handle(e.url));
    return () => sub.remove();
  }, []);

  return createElement(
    SessionContext.Provider,
    { value: { session, loading, linkError, linkPending, clearLinkError: () => setLinkError(null) } },
    children,
  );
}

export function useSession(): SessionState {
  return useContext(SessionContext);
}
