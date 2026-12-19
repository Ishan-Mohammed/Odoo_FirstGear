/* One state object, saved to localStorage. api.js is the only file that changes it. */
import { fresh } from './seed.js';
import { hardSignOut } from '../supabase.js';
const KEY = 'fg_learner_v1';
let state = load();
const subs = new Set();
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return s; } catch (e) { /* ignore */ } return fresh(); }
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ } }
export const get = () => state;
export function set(fn) { fn(state); save(); subs.forEach((f) => f(state)); }
export function reset() { state = fresh(); save(); subs.forEach((f) => f(state)); }
export const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
export const session = {
  get() { try { return JSON.parse(localStorage.getItem('fg_session')); } catch (e) { return null; } },
  clear() { hardSignOut(); },
};
