/* Instructors: the list, "Add instructor", "Edit" and "Deactivate" (Office; add also for the Owner).
   Everything saves to the database through checked functions, so the same record is edited (never copied) and old lessons keep their instructor. */
import * as S from '../../instructor/data.js';
import * as AD from '../adata.js';
import * as SYNC from '../../sync.js';
import { ic, esc, $, $$, toast, drawer, field, seg, bindSeg, segVal, av, bdg, confirmBox } from '../ashared.js';

/* the cars an instructor can be given: every car the school still uses (the list follows the database) */
const carOptions = (cur) => AD.get().fleet.filter((c) => c.kind === 'car' && (c.active !== false || c.id === cur)).map((c) => [c.id, `${c.name} · ${c.model}${c.active === false ? ' (not in use)' : ''}`]);
const shiftLabel = (i) => (i.shift && i.shift[0] >= 780 ? 'Evening (1 PM to 8 PM)' : 'Morning (6 AM to 1 PM)');
const carSelect = (id, cur) => `<select id="${id}" class="in">${carOptions(cur).map(([v, l]) => `<option value="${v}"${v === cur ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;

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
      ${field('Car', carSelect('aiC', ''), 'Instructors on the other shift share a car.')}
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

/* edit any instructor: the same row is updated, so bookings and history stay attached */
export function openEditInstructor(id, { done } = {}) {
  const i = S.get().instrs[id]; if (!i) return;
  const s = drawer({
    title: `Edit ${i.name}`,
    html: `<form id="ei" novalidate>
      ${field('Full name', `<input id="eiN" class="in" autocomplete="off" value="${esc(i.name)}" data-autofocus />`)}
      ${field('Email (their login)', `<input id="eiE" class="in" type="email" autocomplete="off" value="${esc(i.email || '')}" />`, 'If you change it, they use the new email the next time they log in.')}
      ${field('Phone', `<input id="eiPh" class="in" inputmode="numeric" value="${esc(i.phone || '')}" placeholder="98220 00000" />`)}
      ${field('Years of experience', `<input id="eiY" class="in" inputmode="numeric" value="${esc(i.years || 0)}" />`)}
      <div class="field"><span>Shift</span>${seg('esh', [['morning', 'Morning'], ['evening', 'Evening']], i.shift && i.shift[0] >= 780 ? 'evening' : 'morning')}</div>
      <div class="field"><span>Woman instructor</span>${seg('ew', [['no', 'No'], ['yes', 'Yes']], AD.WOMEN.includes(id) ? 'yes' : 'no')}</div>
      ${field('Car', carSelect('eiC', i.car), 'Changing the car does not move lessons that are already booked.')}
      <p class="field__err" id="eiErr" role="alert" style="color:#ff8a94"></p>
      <button class="btn btn--primary" id="eiGo" type="submit">${ic.check} Save changes</button></form>`,
  });
  bindSeg(s.el, 'esh', () => {}); bindSeg(s.el, 'ew', () => {});
  $('#ei', s.el).addEventListener('submit', async (e) => {
    e.preventDefault(); const err = $('#eiErr', s.el), go = $('#eiGo', s.el); err.textContent = '';
    const v = { id, name: $('#eiN', s.el).value.trim(), email: $('#eiE', s.el).value.trim().toLowerCase(), phone: $('#eiPh', s.el).value.trim(),
      years: parseInt($('#eiY', s.el).value.replace(/[^\d]/g, ''), 10) || 0, shift: segVal(s.el, 'esh') || 'morning', woman: segVal(s.el, 'ew') === 'yes', car: $('#eiC', s.el).value };
    if (v.name.length < 2) { err.textContent = 'Enter the instructor\'s name.'; return $('#eiN', s.el).focus(); }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) { err.textContent = 'Enter a valid email address.'; return $('#eiE', s.el).focus(); }
    go.disabled = true;
    const r = await SYNC.updateInstructor(v);
    go.disabled = false;
    if (!r.ok) { err.textContent = r.msg; return; }
    s.close(); toast(`${v.name} updated`, 'ok'); done && done(id);
  });
}

function toggleActive(id, done) {
  const i = S.get().instrs[id]; if (!i) return;
  const off = i.active !== false;
  const run = async () => {
    const r = await SYNC.setInstructorActive(id, !off);
    if (!r.ok) return toast(r.msg, 'warn');
    const n = +r.data || 0;
    toast(off ? `${i.name} deactivated.${n ? ` ${n} learner${n === 1 ? ' is' : 's are'} still assigned: reassign them from Learners.` : ''}` : `${i.name} is active again`, off && n ? 'warn' : 'ok');
    done && done(id);
  };
  if (!off) return run();
  confirmBox({ title: `Deactivate ${i.name}?`, text: 'They cannot be booked and cannot sign in. Their lessons and history are kept. You can reactivate them any time.', ok: 'Deactivate', danger: true, onOk: run });
}

export default {
  title: 'Instructors',
  async render() {
    const ins = S.get().instrs, ids = Object.keys(ins).sort((a, b) => (ins[b].active !== false) - (ins[a].active !== false));
    const live = ids.filter((id) => ins[id].active !== false).length;
    const rows = ids.map((id) => {
      const i = ins[id], off = i.active === false, c = AD.get().fleet.find((f) => f.id === i.car);
      return `<li class="row${off ? ' is-off' : ''}" data-id="${esc(id)}"><span class="who">${av(i.name)}<span><b>${esc(i.name)}</b>${off ? ' ' + bdg('Inactive', 'bad', 'x') : ''}<small>${esc(shiftLabel(i))} · ${esc(i.years)} years · ${esc(i.phone || 'no phone')}${i.email ? ' · ' + esc(i.email) : ''}</small></span></span>
        <span class="acts">${bdg(c ? c.name : String(i.car).replace('car', 'Car '), 'info', 'car')}<button class="btn btn--ghost btn--sm" data-edit="${esc(id)}">Edit</button><button class="btn btn--ghost btn--sm" data-act="${esc(id)}">${off ? 'Reactivate' : 'Deactivate'}</button></span></li>`;
    }).join('');
    return {
      html: `<div class="head rise"><div><h1 class="h1">Instructors</h1><p class="muted small">${live} active${ids.length > live ? `, ${ids.length - live} inactive` : ''}. The Office edits or deactivates them; the Owner can add one. History is always kept.</p></div><button class="btn btn--primary" id="addI">${ic.plus || ''} Add instructor</button></div>
      <div class="card rise"><ul class="hist" id="iList">${rows}</ul></div>`,
      mount(el, ctx) {
        const again = () => setTimeout(() => ctx.refresh({ noAnim: true }), 300);
        $('#addI', el).addEventListener('click', () => openAddInstructor({ done: again }));
        $$('[data-edit]', el).forEach((b) => b.addEventListener('click', () => openEditInstructor(b.dataset.edit, { done: again })));
        $$('[data-act]', el).forEach((b) => b.addEventListener('click', () => toggleActive(b.dataset.act, again)));
      },
    };
  },
};
