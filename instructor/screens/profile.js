import { hardSignOut } from '../../supabase.js';
import * as A from '../iapi.js';
import * as R from '../irules.js';
import * as LR from '../../learner/rules.js';
import { ic, esc, $ } from '../../learner/ui.js';
import { av } from './shared.js';

export default {
  title: 'Profile',
  render() {
    const me = A.me(); const t = A.getToday(me.id); const i = t.ins; const car = t.car;
    const html = `<div class="head"><h1 class="h1">Profile</h1></div>
      <div class="card rise prof">${av(i.name, 'av--big')}<div><h2 class="h2 h2--0">${esc(i.name)}</h2><p class="muted">FirstGear instructor · ${i.years} years</p></div></div>
      <dl class="card rise kv kv--col"><div><dt>Phone</dt><dd>${esc(i.phone)}</dd></div><div><dt>Sign-in</dt><dd>${esc(me.id)}@firstgear.demo</dd></div><div><dt>Shift</dt><dd>${R.t12(i.shift[0])} to ${R.t12(i.shift[1])}</dd></div><div><dt>Hourly rate</dt><dd>${R.money(300)}</dd></div><div><dt>Assigned car</dt><dd>${esc(car.name)} · ${esc(car.model)} · ${esc(car.plate)}${car.status !== 'ok' ? ' · Off road' : ''}</dd></div></dl>
      <button class="btn btn--ghost" id="out">${ic.logout} Log out</button>`;
    return { html, mount(el) { $('#out', el).addEventListener('click', () => { hardSignOut(); sessionStorage.removeItem('fg_iclock'); sessionStorage.removeItem('fg_started'); location.href = 'index.html'; }); } };
  },
};
