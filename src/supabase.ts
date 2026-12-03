import { createClient, User as SupabaseUser } from '@supabase/supabase-js';

export const PRODUCTION_APP_URL = 'https://madrasa-manager.netlify.app';

const DEFAULT_SUPABASE_URL = 'https://roeivodmkndmtadabuno.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable__6sEebSqWmMEmZu_qoRQAA_BkRhCSoJ';

function resolveSupabaseUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== 'string') return DEFAULT_SUPABASE_URL;
  const cleaned = rawUrl.trim().replace(/^["']|["']$/g, '');
  if (!cleaned) return DEFAULT_SUPABASE_URL;

  // Handle accidental Supabase Dashboard URL pasted into env var
  const dashboardMatch = cleaned.match(/supabase\.com\/dashboard\/project\/([a-z0-9]+)/i);
  if (dashboardMatch?.[1]) {
    return `https://${dashboardMatch[1]}.supabase.co`;
  }

  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
  } catch {
    // Fall through to default URL
  }
  return DEFAULT_SUPABASE_URL;
}

function resolveSupabaseKey(rawKey: unknown): string {
  if (typeof rawKey !== 'string') return DEFAULT_SUPABASE_ANON_KEY;
  const cleaned = rawKey.trim().replace(/^["']|["']$/g, '');
  if (!cleaned || cleaned.startsWith('MY_')) return DEFAULT_SUPABASE_ANON_KEY;
  return cleaned;
}

export const supabaseUrl = resolveSupabaseUrl(import.meta.env.VITE_SUPABASE_URL);
export const supabaseAnonKey = resolveSupabaseKey(import.meta.env.VITE_SUPABASE_ANON_KEY);

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
  providerIds: string[];
}

export function mapSupabaseUser(supaUser: SupabaseUser | null): AppUser | null {
  if (!supaUser) return null;

  const meta = supaUser.user_metadata || {};
  const appMeta = supaUser.app_metadata || {};
  const providers: string[] = Array.isArray(appMeta.providers)
    ? appMeta.providers
    : appMeta.provider
    ? [String(appMeta.provider)]
    : ['email'];

  return {
    uid: supaUser.id,
    email: supaUser.email ?? null,
    displayName: (meta.full_name || meta.name || null) as string | null,
    photoURL: (meta.avatar_url || meta.picture || null) as string | null,
    emailVerified: Boolean(supaUser.email_confirmed_at || supaUser.confirmed_at),
    providerIds: providers,
  };
}

export function getAuthRedirectUrl(): string {
  if (typeof window !== 'undefined') {
    if (window.location.hostname === 'madrasa-manager.netlify.app') {
      return PRODUCTION_APP_URL;
    }
    return window.location.origin;
  }
  return PRODUCTION_APP_URL;
}

export function isSchemaMissingError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; message?: string };
  const code = err.code || '';
  const msg = (err.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    msg.includes('does not exist')
  );
}
