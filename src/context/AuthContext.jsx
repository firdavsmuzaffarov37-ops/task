import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const AuthContext = createContext(null);

const ADMIN_SESSION_KEY = 'taskflow_admin_session';
const DEMO_ADMIN_EMAIL = 'admin@gmail.com';
const DEMO_ADMIN_PASS = 'adminjon123';

const DEMO_ADMIN_USER = {
  id: 'admin-local',
  email: DEMO_ADMIN_EMAIL,
  user_metadata: { name: 'Admin', role: 'admin' },
  isDemoAdmin: true,
};

const readAdminSession = () => {
  try {
    return window.localStorage.getItem(ADMIN_SESSION_KEY) === '1';
  } catch {
    return false;
  }
};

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
  const [demoAdmin, setDemoAdmin] = useState(readAdminSession);
  const [loading, setLoading] = useState(isSupabaseConfigured && !readAdminSession());
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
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
    const cleanEmail = email.trim();
    const normalizedEmail = cleanEmail.toLowerCase();

    // Admin shortcut (redirects straight to /admin)
    if (normalizedEmail === DEMO_ADMIN_EMAIL && password === DEMO_ADMIN_PASS) {
      try {
        window.localStorage.setItem(ADMIN_SESSION_KEY, '1');
      } catch {
        /* ignore storage error */
      }
      setDemoAdmin(true);
      return { user: DEMO_ADMIN_USER, isAdmin: true };
    }

    if (!supabase) throw new Error('Authentication service is not configured.');
    const data = await withNetworkRetry(async () => {
      const { data: res, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
      if (error) throw error;
      return res;
    });
    const isAdmin = normalizedEmail === DEMO_ADMIN_EMAIL;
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
      if (signedIn?.session) return signedIn;
    }

    return data;
  }, []);

  const signOut = useCallback(async () => {
    if (demoAdmin) {
      try {
        window.localStorage.removeItem(ADMIN_SESSION_KEY);
      } catch {
        /* ignore storage error */
      }
      setDemoAdmin(false);
    }
    if (supabase && session) {
      setSession(null);
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    }
  }, [demoAdmin, session]);

  const openAuthModal = useCallback(() => setAuthModalOpen(true), []);
  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);

  const user = session?.user || (demoAdmin ? DEMO_ADMIN_USER : null);
  const isAdmin = Boolean(demoAdmin || session?.user?.email?.toLowerCase() === DEMO_ADMIN_EMAIL);

  const value = useMemo(
    () => ({
      user,
      isAdmin,
      isDemoAdmin: demoAdmin,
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
    [user, isAdmin, demoAdmin, session, loading, signIn, signUp, signOut, authModalOpen, openAuthModal, closeAuthModal],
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
