/* The connection to the FirstGear database (Supabase).
 * The publishable key is SAFE to be public: the database rules (Row Level Security) protect the data.
 * NEVER put the secret / service_role key in this file. */
import { createClient } from './vendor/supabase-js.mjs';

export const SUPABASE_URL = 'https://kcnlkehyuwthhflkviht.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_h3m4NyKz9npm3fMvtB--MA_yYp-QYWA';

/* "Remember me": ticked = stay signed in on this device until they log out (fg_keep = '1').
   Not ticked (fg_keep = '0') = signed out once the browser has been closed for a while. Every open page
   writes a heartbeat; a start-up with an old heartbeat means the browser was closed. The password is never stored here. */
const wipeLogin = () => { try { localStorage.removeItem('fg_session'); Object.keys(localStorage).filter((k) => k.startsWith('sb-') && k.endsWith('-auth-token')).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* private mode */ } };
try {
  const last = +localStorage.getItem('fg_alive') || 0;
  if (localStorage.getItem('fg_keep') === '0' && last && Date.now() - last > 45000) wipeLogin();
  const beat = () => { try { localStorage.setItem('fg_alive', String(Date.now())); } catch (e) { /* ignore */ } };
  beat(); setInterval(beat, 10000); addEventListener('pagehide', beat);
} catch (e) { /* private mode: nothing to remember */ }

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });

/* Log out for real: clear our own session note AND the database login. */
export function hardSignOut() {
  try {
    localStorage.removeItem('fg_session');
    Object.keys(localStorage).filter((k) => k.startsWith('sb-') && k.endsWith('-auth-token')).forEach((k) => localStorage.removeItem(k));
  } catch (e) { /* private mode */ }
  try { sb.auth.signOut({ scope: 'local' }); } catch (e) { /* ignore */ }
}
