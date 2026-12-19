import * as A from '../iapi.js';
import * as R from '../irules.js';
import * as LR from '../../learner/rules.js';
import { ic, esc, sheet, toast, initials, $, $$ } from '../../learner/ui.js';

const P = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
Object.assign(ic, {
  phone: P('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'),
  note: P('<path d="M5 3h10l4 4v14H5z"/><path d="M9 12h6M9 16h6"/>'),
  fuel: P('<path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h14M15 9h2a2 2 0 0 1 2 2v6a1.5 1.5 0 0 0 3 0V9l-3-3"/><path d="M7 8h6"/>'),
  back: P('<path d="M15 5l-7 7 7 7"/>'),
  next: P('<path d="M9 5l7 7-7 7"/>'),
  leave: P('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18M9.5 14.5l5 4M14.5 14.5l-5 4"/>'),
});
export const av = (name, cls = '') => `<span class="av ${cls}" aria-hidden="true">${esc(initials(name))}</span>`;
export const tag = (txt, kind = 'info', icon = 'info') => `<span class="badge badge--${kind}">${ic[icon] || ''}${esc(txt)}</span>`;
export const chipHtml = (l, nextId) => { const c = R.chip(l, nextId); const kind = { done: 'ok', pending: 'warn', next: 'next', up: 'info', late: 'bad', wait: 'warn' }[c.key]; return `<span class="badge badge--${kind}">${ic[c.icon] || ic.info}${esc(c.label)}</span>`; };
export const learnerTags = (l, iid) => [
  l.women ? tag(R.womanTag, 'info', 'woman') : '',
  l.prev && l.reassigned === iid ? tag(R.newToYou(l.prev), 'warn', 'info') : '',
].join('');

/* one timeline row. Used by Today and Schedule */
export function lessonRow(l, nextId, { link = true } = {}) {
  const lr = A.learnerView(l.learner); const c = R.chip(l, nextId);
  const no = (lr.done || 0) + (l.status === 'done' || l.status === 'late' ? 0 : 1);
  const lessonNo = l.no || (l.status === 'done' ? lr.done : no);
  return `<li class="lrow lrow--${c.key} rise" data-id="${esc(l.id)}">
    <button class="lrow__b" data-lesson="${esc(l.id)}" aria-label="Lesson with ${esc(lr.name)}, ${LR.fmtMin(l.start)}">
      <span class="lrow__t"><b>${LR.fmtMin(l.start)}</b><small>${l.dur} min</small></span>
      <span class="lrow__m"><b>${esc(lr.name)}</b><small>Lesson ${lessonNo} · ${esc(lr.area)} · ${esc(LR.carOf(l.car) ? LR.carOf(l.car).name : l.car)}${l.movedFrom ? ` · moved from ${esc(A.firstName(nameOfInstr(l.movedFrom)))}` : ''}</small></span>
      <span class="lrow__s">${chipHtml(l, nextId)}</span>
    </button>
    ${c.key === 'pending' ? `<a class="chip chip--add" href="#/note/${encodeURIComponent(l.id)}">${ic.note} Add note</a>` : ''}
  </li>`;
}
const nameOfInstr = (id) => ({ ramesh: 'Ramesh Jadhav', sunita: 'Sunita Pawar', anil: 'Anil Gaikwad', meera: 'Meera Kulkarni' }[id] || id);

export function callSheet(l) {
  sheet({ title: 'Calling…', html: `<div class="center callbox">${av(l.name, 'av--big')}<h3 class="h3">${esc(l.name)}</h3><p class="muted">${esc(l.phone)}</p><p class="small muted">This is a demo. No call is made.</p></div><div class="sheet__btns"><button class="btn btn--danger" data-x data-autofocus>${ic.x} End call</button></div>` });
}

/* bottom sheet for a lesson (Schedule and Today) */
export function lessonSheet(lid) {
  const d = A.getNoteLesson(lid); if (!d) return toast('Lesson not found.', 'warn');
  const { l, learner } = d; const pend = l.status === 'done' && !l.noteDone;
  const s = sheet({ title: learner.name, html: `
    <p class="muted">${LR.relDay(l.date)} · ${LR.fmtRange(l.start, l.dur)}</p>
    <div class="chips">${chipHtml(l, null)}${l.status === 'late' ? tag(R.lateBadge, 'bad', 'warn') : ''}${learnerTags(learner, l.instr)}</div>
    <ul class="facts"><li>${ic.pin}<span>Pick-up: ${esc(l.pickup || learner.pickup)}</span></li><li>${ic.car}<span>${esc(LR.carLabel(l.car) || l.car)}${l.carWait ? ' · ' + R.waitMessage : ''}</span></li><li>${ic.progress}<span>Lesson ${l.no || (learner.done + (l.status === 'done' ? 0 : 1))} of ${learner.total} · readiness ${learner.ready}%</span></li></ul>
    ${l.status === 'late' ? `<p class="warnbox warnbox--soft">${ic.warn}<span>Cancelled ${l.cancelledAt ? 'at ' + esc(l.cancelledAt) + ', ' : ''}under 3 hours before. The learner's lesson is used, and it is not counted in your hours.</span></p>` : ''}
    <div class="sheet__btns"><a class="btn ${pend ? 'btn--primary' : 'btn--ghost'}" href="#/note/${encodeURIComponent(l.id)}" data-x>${ic.note} ${l.noteDone ? 'View note' : 'Open note'}</a><a class="btn btn--ghost" href="#/learners/${learner.id}" data-x>${ic.profile} View learner</a></div>` });
  s.el.addEventListener('click', (e) => { if (e.target.closest('a')) s.close(); });
}
export function bindLessons(root) {
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-lesson]'); if (b) lessonSheet(b.dataset.lesson); });
}
