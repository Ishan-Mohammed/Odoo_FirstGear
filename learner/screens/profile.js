import * as api from '../api.js';
import * as R from '../rules.js';
import { ic, esc, toast, $, initials } from '../ui.js';
import { session } from '../store.js';

export default {
  title: 'Profile',
  render() {
    const st = api.getJourney(), lr = st.learner;
    const html = `<div class="head"><h1 class="h1">Profile</h1></div>
      <section class="card prof"><span class="av av--big">${esc(initials(lr.name))}</span><div><h2 class="h2 h2--0">${esc(lr.name)}</h2><p class="muted">Learner · ${esc(lr.area)}</p></div></section>
      <section class="card"><dl class="lines lines--plain">
        <div><dt>Course</dt><dd>${esc(lr.course)} · ${R.inr(lr.fee)}</dd></div>
        <div><dt>Phone</dt><dd>${esc(lr.phone)}</dd></div>
        ${lr.parent ? `<div><dt>Parent linked</dt><dd>${esc(lr.parent)}</dd></div>` : ''}</dl>
        <label class="field"><span>Usual instructor</span><select id="usual">${lr.usual ? '' : '<option value="" selected>No usual instructor yet</option>'}${api.instructors().map((i) => `<option value="${i.id}" ${lr.usual === i.id ? 'selected' : ''}>${esc(i.name)}${i.w ? ' (woman)' : ''}</option>`).join('')}</select></label>
        <label class="field"><span>Pick-up address</span><input id="pick" value="${esc(lr.pickup)}" maxlength="80"></label>
        <div class="row"><button class="btn btn--primary" id="save">Save changes</button></div></section>
      <section class="card"><button class="btn btn--danger" id="out">${ic.logout} Log out</button></section>`;
    return {
      html,
      mount(el, { refresh }) {
        $('#save', el).addEventListener('click', () => {
          const v = $('#pick', el).value.trim();
          if (v.length < 4) return toast('Enter a pick-up address.', 'warn');
          try { api.setPickup(v); api.setUsual($('#usual', el).value); toast('Profile saved'); refresh({ keep: true }); } catch (e) { toast('Could not save. Retry.', 'bad'); }
        });
        $('#out', el).addEventListener('click', () => { session.clear(); toast('Logged out'); setTimeout(() => { location.href = 'index.html'; }, 350); });
      },
    };
  },
};
