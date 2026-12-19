/* The connection to the FirstGear database (Supabase).
 * The publishable key is SAFE to be public: the database rules (Row Level Security) protect the data.
 * NEVER put the secret / service_role key in this file. */
import { createClient } from './vendor/supabase-js.mjs';

export const SUPABASE_URL = 'https://kcnlkehyuwthhflkviht.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_h3m4NyKz9npm3fMvtB--MA_yYp-QYWA';

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });

/* Log out for real: clear our own session note AND the database login. */
export function hardSignOut() {
  try {
    localStorage.removeItem('fg_session');
    Object.keys(localStorage).filter((k) => k.startsWith('sb-') && k.endsWith('-auth-token')).forEach((k) => localStorage.removeItem(k));
  } catch (e) { /* private mode */ }
  try { sb.auth.signOut({ scope: 'local' }); } catch (e) { /* ignore */ }
}
