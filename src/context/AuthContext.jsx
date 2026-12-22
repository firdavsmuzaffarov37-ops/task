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

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data?.session || null);
      setLoading(false);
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
    const normalizedEmail = email.trim().toLowerCase();

    // Demo admin shortcut (redirects straight to /admin)
    if (normalizedEmail === DEMO_ADMIN_EMAIL && password === DEMO_ADMIN_PASS) {
      try {
        window.localStorage.setItem(ADMIN_SESSION_KEY, '1');
      } catch {
        /* ignore storage error */
      }
      setDemoAdmin(true);
      return { user: DEMO_ADMIN_USER, isAdmin: true };
    }

    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
    const isAdmin = normalizedEmail === DEMO_ADMIN_EMAIL;
    return { ...data, isAdmin };
  }, []);

  const signUp = useCallback(async (email, password, name) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    });
    if (error) throw error;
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
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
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

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
