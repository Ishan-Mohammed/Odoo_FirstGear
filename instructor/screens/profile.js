import { hardSignOut } from '../../supabase.js';
import * as A from '../iapi.js';
import * as R from '../irules.js';
import * as LR from '../../learner/rules.js';
import * as SYNC from '../../sync.js';
import { ic, esc, $, sheet, toast } from '../../learner/ui.js';
import { av } from './shared.js';

export default {
  title: 'Profile',
  render() {
    const me = A.me(); const t = A.getToday(me.id); const i = t.ins; const car = t.car;
    const html = `<div class="head"><h1 class="h1">Profile</h1></div>
      <div class="card rise prof">${av(i.name, 'av--big')}<div><h2 class="h2 h2--0">${esc(i.name)}</h2><p class="muted">FirstGear instructor · ${i.years} years</p></div></div>
      <dl class="card rise kv kv--col"><div><dt>Phone</dt><dd>${esc(i.phone)}</dd></div><div><dt>Sign-in email</dt><dd>${esc(i.email || '—')}</dd></div><div><dt>Shift</dt><dd>${R.t12(i.shift[0])} to ${R.t12(i.shift[1])}</dd></div><div><dt>Hourly rate</dt><dd>${R.money(300)}</dd></div><div><dt>Assigned car</dt><dd>${esc(car.name)} · ${esc(car.model)} · ${esc(car.plate)}${car.status !== 'ok' ? ' · Off road' : ''}</dd></div></dl>
      <button class="btn btn--primary" id="editMe">${ic.gear || ""} Edit my details</button>
      <button class="btn btn--ghost" id="out">${ic.logout} Log out</button>`;
    return { html, mount(el, ctx) {
      $('#editMe', el).addEventListener('click', () => {
        /* an instructor can change only their own details; the database refuses anything else */
        const s = sheet({ title: 'Edit my details', html: `<form id="em" novalidate class="sform">
          <label class="field"><span>Full name</span><input id="emN" autocomplete="name" value="${esc(i.name)}" data-autofocus></label>
          <label class="field"><span>Phone</span><input id="emP" inputmode="numeric" autocomplete="tel" value="${esc(i.phone || '')}" placeholder="98220 00000"></label>
          <label class="field"><span>Email (your sign-in)</span><input id="emE" type="email" autocomplete="email" value="${esc(i.email || '')}"></label>
          <label class="field"><span>Years of experience</span><input id="emY" inputmode="numeric" value="${esc(i.years || 0)}"></label>
          <p class="field__err" id="emErr" role="alert" style="color:#ff8a94"></p>
          <button class="btn btn--primary" id="emGo" type="submit">${ic.check} Save</button></form>` });
        $('#em', s.el).addEventListener('submit', async (e) => {
          e.preventDefault(); const err = $('#emErr', s.el), go = $('#emGo', s.el); err.textContent = '';
          const v = { name: $('#emN', s.el).value.trim(), phone: $('#emP', s.el).value.trim(), email: $('#emE', s.el).value.trim().toLowerCase(), years: parseInt($('#emY', s.el).value.replace(/[^\d]/g, ''), 10) || 0 };
          if (v.name.length < 2) { err.textContent = 'Enter your name.'; return $('#emN', s.el).focus(); }
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) { err.textContent = 'Enter a valid email address.'; return $('#emE', s.el).focus(); }
          go.disabled = true; const r = await SYNC.updateMyProfile(v); go.disabled = false;
          if (!r.ok) { err.textContent = r.msg; return; }
          s.close(); toast('Details saved', 'ok'); ctx && ctx.refresh && ctx.refresh({ noAnim: true });
        });
      });
      $('#out', el).addEventListener('click', () => { hardSignOut(); sessionStorage.removeItem('fg_iclock'); sessionStorage.removeItem('fg_started'); location.href = 'index.html'; }); } };
  },
};
