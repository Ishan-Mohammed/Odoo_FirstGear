/* Instructors: the list, and the "Add instructor" form (Office and Owner). Saves to the database with the login the staff member chooses. */
import * as S from '../../instructor/data.js';
import * as SYNC from '../../sync.js';
import { ic, esc, $, toast, drawer, field, seg, bindSeg, segVal, av, bdg } from '../ashared.js';

const CARS = [['car3', 'Car 3 · Swift'], ['car5', 'Car 5 · i10'], ['car7', 'Car 7 · Swift']];
const shiftLabel = (i) => (i.shift && i.shift[0] >= 780 ? 'Evening (1 PM to 8 PM)' : 'Morning (6 AM to 1 PM)');

export function openAddInstructor({ done } = {}) {
  const s = drawer({
    title: 'Add instructor',
    html: `<form id="ai" novalidate>
      <p class="muted small">This creates the instructor's login. Share the email and password with them. They sign in on the Instructor tab.</p>
      ${field('Full name', '<input id="aiN" class="in" autocomplete="off" placeholder="e.g. Sachin Rane" data-autofocus />')}
      ${field('Email (their login)', '<input id="aiE" class="in" type="email" autocomplete="off" placeholder="name@firstgear.demo" />')}
      ${field('Password (at least 6 characters)', '<input id="aiP" class="in" type="text" autocomplete="off" placeholder="Choose a password to give them" />')}
      ${field('Phone', '<input id="aiPh" class="in" inputmode="numeric" placeholder="98220 00000" />')}
      ${field('Years of experience', '<input id="aiY" class="in" inputmode="numeric" value="3" />')}
      <div class="field"><span>Shift</span>${seg('ash', [['morning', 'Morning'], ['evening', 'Evening']], 'morning')}</div>
      <div class="field"><span>Woman instructor</span>${seg('aw', [['no', 'No'], ['yes', 'Yes']], 'no')}</div>
      ${field('Car', `<select id="aiC" class="in">${CARS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>`, 'Instructors on the other shift share a car.')}
      <p class="field__err" id="aiErr" role="alert" style="color:#ff8a94"></p>
      <button class="btn btn--primary" id="aiGo" type="submit">${ic.check} Add instructor</button></form>`,
  });
  bindSeg(s.el, 'ash', () => {}); bindSeg(s.el, 'aw', () => {});
  $('#ai', s.el).addEventListener('submit', async (e) => {
    e.preventDefault(); const err = $('#aiErr', s.el), go = $('#aiGo', s.el); err.textContent = '';
    const v = { name: $('#aiN', s.el).value.trim(), email: $('#aiE', s.el).value.trim().toLowerCase(), password: $('#aiP', s.el).value, phone: $('#aiPh', s.el).value.trim(),
      years: parseInt($('#aiY', s.el).value.replace(/[^\d]/g, ''), 10) || 0, shift: segVal(s.el, 'ash') || 'morning', woman: segVal(s.el, 'aw') === 'yes', car: $('#aiC', s.el).value };
    if (v.name.length < 2) { err.textContent = 'Enter the instructor\'s name.'; return $('#aiN', s.el).focus(); }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) { err.textContent = 'Enter a valid email address.'; return $('#aiE', s.el).focus(); }
    if (v.password.length < 6) { err.textContent = 'The password must be at least 6 characters.'; return $('#aiP', s.el).focus(); }
    go.disabled = true;
    const r = await SYNC.addInstructor(v);
    go.disabled = false;
    if (!r.ok) { err.textContent = r.msg; return; }
    s.close(); toast(`${v.name} added. Login: ${v.email}`, 'ok'); done && done(r.id);
  });
}

export default {
  title: 'Instructors',
  async render() {
    const ins = S.get().instrs;
    const rows = Object.entries(ins).map(([id, i]) => `<li class="row"><span class="who">${av(i.name)}<span><b>${esc(i.name)}</b><small>${esc(shiftLabel(i))} · ${esc(i.years)} years · ${esc(i.phone || '')}</small></span></span><span>${bdg(i.car.replace('car', 'Car '), 'info', 'car')}</span></li>`).join('');
    return {
      html: `<div class="head rise"><div><h1 class="h1">Instructors</h1><p class="muted small">${Object.keys(ins).length} instructors. Only the Office and the Owner can add one.</p></div><button class="btn btn--primary" id="addI">${ic.plus || ''} Add instructor</button></div>
      <div class="card rise"><ul class="hist" id="iList">${rows}</ul></div>`,
      mount(el, ctx) { $('#addI', el).addEventListener('click', () => openAddInstructor({ done: () => setTimeout(() => ctx.refresh({ noAnim: true }), 400) })); },
    };
  },
};
