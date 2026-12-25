import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const AuthContext = createContext(null);

const CYRILLIC_LOOKALIKES = {
  а: 'a', А: 'A', е: 'e', Е: 'E', о: 'o', О: 'O',
  р: 'p', Р: 'P', с: 'c', С: 'C', х: 'x', Х: 'X',
};
const normalizeLookalikes = (str) =>
  str.replace(/[аАеЕоОрРсСхХ]/g, (ch) => CYRILLIC_LOOKALIKES[ch] || ch);

const isInvalidCredsError = (err) =>
  Boolean(err && typeof err.message === 'string' && /invalid login credentials/i.test(err.message));

const deriveNameFromEmail = (email) => {
  const raw = (email.split('@')[0] || 'User').replace(/[._-]+/g, ' ').trim();
  return raw ? raw.replace(/\b\w/g, (c) => c.toUpperCase()) : 'User';
};

const isUserAdmin = (u) => Boolean(u?.app_metadata?.role === 'admin');

const isNetworkFetchError = (err) =>
  err && typeof err.message === 'string' && /failed to fetch|networkerror|load failed/i.test(err.message);

async function withNetworkRetry(fn) {
  try {
    return await fn();
  } catch (err) {
    if (!isNetworkFetchError(err)) throw err;
    await new Promise((r) => setTimeout(r, 700));
    return fn();
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.removeItem('taskflow_admin_session');
    } catch {
      /* ignore storage error */
    }
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return undefined;
    }
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data?.session || null);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession || null);
      setLoading(false);
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email, password) => {
    if (!supabase) throw new Error('Authentication service is not configured.');
    const cleanEmail = normalizeLookalikes(email.trim()).toLowerCase();

    const attempt = (pw) =>
      withNetworkRetry(async () => {
        const { data: res, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password: pw });
        if (error) throw error;
        return res;
      });

    let data;
    let authAction = 'sign_in';
    let lastInvalidErr = null;

    try {
      data = await attempt(password);
    } catch (err) {
      if (!isInvalidCredsError(err)) throw err;
      lastInvalidErr = err;
      const trimmed = password.trim();
      const normalized = normalizeLookalikes(trimmed);
      const candidates = [trimmed, normalized].filter((c, i, arr) => c && c !== password && arr.indexOf(c) === i);

      for (const candidate of candidates) {
        try {
          data = await attempt(candidate);
          lastInvalidErr = null;
          break;
        } catch (retryErr) {
          if (!isInvalidCredsError(retryErr)) throw retryErr;
          lastInvalidErr = retryErr;
        }
      }

      // If email is not registered yet, automatically create account & sign in cleanly.
      // Existing accounts (including Admin) are protected because signUp returns no session & empty identities.
      if (!data && lastInvalidErr) {
        const cleanPw = password.trim();
        if (cleanPw.length < 6) {
          throw new Error('Password should be at least 6 characters.');
        }
        const signUpRes = await withNetworkRetry(async () => {
          const { data: res, error } = await supabase.auth.signUp({
            email: cleanEmail,
            password: cleanPw,
            options: { data: { name: deriveNameFromEmail(cleanEmail) } },
          });
          if (error) throw error;
          return res;
        });

        if (signUpRes?.session) {
          data = signUpRes;
          authAction = 'sign_up';
        } else if (signUpRes?.user?.identities?.length > 0) {
          data = await attempt(cleanPw);
          authAction = 'sign_up';
        } else {
          // Email already exists with a different password
          throw lastInvalidErr;
        }
      }
    }

    if (data?.session) {
      supabase.rpc('record_auth_event', { p_action: authAction }).then(() => {}, () => {});
    }
    const isAdmin = isUserAdmin(data?.user);
    return { ...data, isAdmin };
  }, []);

  const signUp = useCallback(async (email, password, name) => {
    if (!supabase) throw new Error('Authentication service is not configured.');
    const cleanEmail = email.trim();
    const data = await withNetworkRetry(async () => {
      const { data: res, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: { data: { name } },
      });
      if (error) throw error;
      return res;
    });

    // Since DB auto-confirms email_confirmed_at on insert, sign in immediately if GoTrue didn't return a session
    if (!data?.session) {
      const signedIn = await withNetworkRetry(async () => {
        const { data: loginRes, error: loginErr } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (loginErr) throw loginErr;
        return loginRes;
      });
      if (signedIn?.session) {
        supabase.rpc('record_auth_event', { p_action: 'sign_up' }).then(() => {}, () => {});
        return signedIn;
      }
    } else {
      supabase.rpc('record_auth_event', { p_action: 'sign_up' }).then(() => {}, () => {});
    }

    return data;
  }, []);

  const signOut = useCallback(async () => {
    if (supabase && session) {
      setSession(null);
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    }
  }, [session]);

  const openAuthModal = useCallback(() => setAuthModalOpen(true), []);
  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);

  const user = session?.user || null;
  const isAdmin = isUserAdmin(user);

  const value = useMemo(
    () => ({
      user,
      isAdmin,
      session,
      loading,
      isConfigured: isSupabaseConfigured,
      signIn,
      signUp,
      signOut,
      authModalOpen,
      openAuthModal,
      closeAuthModal,
    }),
    [user, isAdmin, session, loading, signIn, signUp, signOut, authModalOpen, openAuthModal, closeAuthModal],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function formatAuthError(err, t) {
  const msg = err?.message || '';
  if (/invalid login credentials/i.test(msg)) return t('auth.errInvalidCredentials');
  if (/user already registered|already been registered/i.test(msg)) return t('auth.errAlreadyRegistered');
  if (/at least 6 characters|password should be/i.test(msg)) return t('auth.errWeakPassword');
  if (/failed to fetch|networkerror|load failed/i.test(msg)) return t('auth.syncError');
  return msg || t('auth.syncError');
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
