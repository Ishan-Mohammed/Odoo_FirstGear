import * as A from '../iapi.js';
import * as R from '../irules.js';
import * as LR from '../../learner/rules.js';
import { ic, esc, stars, stateBox, ring, $, $$ } from '../../learner/ui.js';
import { av, tag, learnerTags, callSheet } from './shared.js';

const F = { q: '', f: 'all' };
const rdy = (l) => l.ready >= 85;
const rchip = (l) => { const k = R.readyLabel(l); return `<span class="badge badge--${k === 'Ready' ? 'ok' : k === 'Almost' ? 'warn' : 'bad'}">${ic[k === 'Ready' ? 'check' : k === 'Almost' ? 'clock' : 'warn']}${k === 'Ready' ? 'Ready' : k === 'Almost' ? 'Almost ready' : 'Not yet'}</span>`; };

export const list = {
  title: 'Learners',
  render() {
    const me = A.me(); const all = A.getLearners(me.id);
    const cards = () => {
      const q = F.q.trim().toLowerCase();
      const rows = all.filter((l) => (!q || l.name.toLowerCase().includes(q) || l.area.toLowerCase().includes(q))
        && (F.f === 'all' || (F.f === 'ready' && (rdy(l) || l.test === 'Ready')) || (F.f === 'test' && l.test) || (F.f === 'new' && l.newToMe)));
      if (!all.length) return stateBox('empty', 'No learners yet', 'Learners assigned to you will show up here.');
      if (!rows.length) return stateBox('empty', 'No learners match', 'Try a different search or filter.');
      return `<ul class="lcards">${rows.map((l, i) => `<li class="rise" style="--i:${i}"><a class="card lcard tilt" href="#/learners/${l.id}">
        <div class="lcard__top">${av(l.name)}<div class="lcard__n"><b>${esc(l.name)}</b><small>${esc(l.area)}</small></div>
          <span class="ring2">${ring({ pct: Math.round((l.done / l.total) * 100), size: 56, stroke: 6, center: `<b>${l.done}</b>`, sub: '', id: 'r' + l.id })}<small>${l.done} of ${l.total}</small></span></div>
        <p class="lcard__note">${l.last ? esc(l.last.text) : 'No notes yet.'}</p>
        <div class="chips">${rchip(l)}${l.test ? tag('Test next week', 'info', 'flag') : ''}${l.reassignedTo ? tag('Reassigned to ' + l.reassignedTo, 'warn', 'info') : ''}${l.newToMe ? tag(R.newToYou(l.prev), 'warn', 'info') : ''}${l.women ? tag(R.womanTag, 'info', 'woman') : ''}</div></a></li>`).join('')}</ul>`;
    };
    const html = `<div class="head"><h1 class="h1">Learners</h1><span class="chip chip--big"><b>${all.length}</b> total</span></div>
      <label class="field search"><span class="sr-only">Search learners</span><input id="q" type="search" placeholder="Search by name or area" value="${esc(F.q)}" autocomplete="off"></label>
      <div class="chips fchips" role="group" aria-label="Filter">${[['all', 'All'], ['ready', 'Ready'], ['test', 'Test next week'], ['new', 'New to me']].map(([k, t]) => `<button class="chip chip--btn ${F.f === k ? 'is-on' : ''}" data-f="${k}" aria-pressed="${F.f === k}">${t}</button>`).join('')}</div>
      <div id="lc">${cards()}</div>`;
    return {
      html,
      mount(el) {
        const paint = () => { $('#lc', el).innerHTML = cards(); $$('#lc .rise', el).forEach((c) => { c.style.opacity = 1; c.style.transform = 'none'; c.style.animation = 'none'; }); };
        $('#q', el).addEventListener('input', (e) => { F.q = e.target.value; paint(); });
        el.addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (!b) return; F.f = b.dataset.f; $$('[data-f]', el).forEach((x) => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', x === b); }); paint(); });
      },
    };
  },
};

const STAGES = ['Documents', "Learner's licence", '30-day wait', 'Test'];
export const view = {
  title: 'Learner',
  render(params) {
    const me = A.me(); const d = A.getLearner(params[0]);
    if (!d) return { html: stateBox('empty', 'Learner not found', 'They may have been reassigned.') + '<p class="center"><a class="btn btn--primary" href="#/learners">Back to Learners</a></p>' };
    const { l, lastLesson } = d; const cur = l.stage === 'test' ? 3 : 2;
    const html = `<a class="backlink" href="#/learners">${ic.back} Learners</a>
      <div class="card rise nhead">${av(l.name, 'av--big')}<div><h1 class="h2 h2--0">${esc(l.name)}</h1><p class="muted">Car + Licence · lesson ${l.done} of ${l.total}</p>
        <ul class="facts"><li>${ic.phone}<span>${esc(l.phone)}</span></li><li>${ic.pin}<span>Pick-up: ${esc(l.pickup)}</span></li><li>${ic.profile}<span>Instructor: ${esc(d.instrName)}</span></li></ul>
        <div class="chips">${learnerTags(l, me.id)}${l.test ? tag('Test next week', 'info', 'flag') : ''}</div>
        <div class="row"><button class="btn btn--ghost btn--sm" id="callL">${ic.phone} Call learner</button>${lastLesson ? `<a class="btn btn--primary btn--sm" href="#/note/${encodeURIComponent(lastLesson.id)}">${ic.note} Add note</a>` : ''}</div></div></div>
      <div class="grid2"><div class="card rise"><p class="eyebrow">Skills</p><ul class="skills">${l.skills.map(([n, v]) => `<li><div class="skills__t"><span>${esc(n)}</span><b>${v}%</b></div><div class="bar"><i data-w="${v}" class="${v < 50 ? 'bar--low' : ''}" style="width:0"></i></div></li>`).join('')}</ul></div>
        <div class="card rise"><p class="eyebrow">Ready for test?</p><div class="ringrow">${ring({ pct: l.ready, size: 132, stroke: 12, center: `<b>${l.ready}%</b>`, sub: 'ready', id: 'rdy' })}<div>${rchip(l)}<p class="muted small">${l.ready >= 85 ? 'Meets the school bar for the RTO test.' : 'Needs more practice before the RTO test.'}</p></div></div>
          <p class="eyebrow eyebrow--sp">Licence stage</p><ol class="stepper">${STAGES.map((s, i) => `<li class="${i < cur ? 'is-done' : i === cur ? 'is-now' : ''}"><i>${i < cur ? ic.check : i + 1}</i><small>${s}</small></li>`).join('')}</ol></div></div>
      <section class="card rise"><p class="eyebrow">Notes from all instructors</p>
        ${l.notes.length ? `<ol class="tline">${l.notes.map((n) => `<li><i></i><div><div class="note__top"><b>Lesson ${n.no} · ${esc(({ ramesh: 'Ramesh Jadhav', sunita: 'Sunita Pawar', anil: 'Anil Gaikwad', meera: 'Meera Kulkarni' })[n.instr] || n.instr)}</b><span>${LR.fmtDay(n.date)}</span></div><p>${esc(n.text)}</p>${stars(n.stars)}</div></li>`).join('')}</ol>` : stateBox('empty', 'No notes yet', 'Notes appear here after each lesson.')}</section>`;
    return { html, mount(el) { $('#callL', el).addEventListener('click', () => callSheet(l)); } };
  },
};
