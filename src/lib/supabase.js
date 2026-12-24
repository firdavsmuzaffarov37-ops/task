import { createClient } from '@supabase/supabase-js';

const rawUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(rawUrl && supabaseKey);

const clientUrl =
  isSupabaseConfigured && import.meta.env.DEV && typeof window !== 'undefined'
    ? `${window.location.origin}/api/cloud`
    : rawUrl;

export const supabase = isSupabaseConfigured
  ? createClient(clientUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'taskflow_cloud_auth',
      },
    })
  : null;
